// Screenshots of the real game. Usage: node tools/shots.mjs <folder> [scene...]  (needs `npm run dev`)
import { mkdirSync } from 'node:fs';
import { launch, openGame } from './lib.mjs';
import { stage } from './stage.mjs';

const [out = 'shots', ...only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const SCENES = {
  title: { play: false },
  day: { hour: 9 },
  noon: { hour: 13, at: [60, 41] },
  station: { hour: 17.8, at: [70, 38] },
  baseDay: { hour: 16.5, base: true, at: [46.5, 56.5] },
  baseNight: { hour: 22.6, base: true, at: [46.5, 61.6], torch: true },
  horde: { hour: 23, base: true, at: [36.8, 58.5], zombies: 26, gear: true, torch: true, walls: 'scrapwall' },
  forecast: { day: 6, hour: 9, base: true, at: [46.5, 62.5], plan: { kind: 'pincer', sides: ['east', 'west'], size: 4, waves: [['walker', 'walker'], ['runner'], ['saboteur']] } },
  specials: { day: 10, hour: 12, at: [56, 47], freeze: true, foes: [['saboteur', -2.4, 1.2], ['bloated', -0.6, 1.9], ['colossus', 1.6, 1.6], ['brute', 3.4, 0.6], ['walker', -3.8, 0]] },
  specialsNight: { day: 10, hour: 23, base: true, at: [36.8, 58.5], torch: true, gear: true, freeze: true, foes: [['saboteur', -3, -1.5], ['bloated', -3.4, 0.5], ['colossus', -4.2, 2.4], ['bloated', -5, -2.5], ['walker', -2.4, 1.8]] },
  morning: { day: 7, hour: 6.2, base: true, at: [36.8, 63.5], gear: true, report: { slain: { player: 9, turret: 12, spikes: 6, bloated: 2, ballista: 1 }, absorbed: { woodwall: 1240, loophole: 310, wooddoor: 80 }, lost: { woodwall: 3, spikes: 2, barbedwire: 1 }, hurt: 34, spoils: 9 } },
  morningQuiet: { day: 7, hour: 6.2, at: [46.5, 56.5], size: { width: 960, height: 540 }, report: {} },
  piles: { day: 7, hour: 9, base: true, at: [36.8, 62.5], piles: [['spoils', -2, 0], ['spoils', -4, 1], ['spoils', -1, 2], ['trove', 2, 2], ['trove', -3, 3]] },
  pilesNight: { day: 7, hour: 23, base: true, at: [36.8, 62.5], torch: true, piles: [['spoils', -2, 0], ['spoils', -4, 1], ['spoils', -1, 2], ['trove', 2, 2], ['trove', -3, 3]] },
  rain: { hour: 11, at: [56, 50], weather: 'rain' },
  build: { hour: 10, base: true, at: [46.5, 62], build: 'leisure', gear: true },
  buildSmall: { hour: 10, base: true, at: [46.5, 62], build: 'build', gear: true, size: { width: 960, height: 540 } },
  menu: { hour: 10, base: true, at: [46.5, 62], build: 'build', gear: true, menu: true },
  menuSmall: { hour: 10, base: true, at: [46.5, 62], build: 'build', gear: true, menu: true, size: { width: 960, height: 540 } },
  pause: { hour: 10, at: [46.5, 56.5], screen: 'pause' },
  craft: { hour: 10, base: true, at: [48.5, 59.9], gear: true, screen: 'craft' },
  invent: { hour: 10, base: true, at: [48.5, 59.9], gear: true, screen: 'invent' },
  bag: { hour: 10, at: [46.5, 56.5], gear: true, screen: 'bag' },
  dead: { hour: 20, dead: true },
  small: { hour: 9, size: { width: 960, height: 540 }, gear: true },
};

async function shoot(browser, name) {
  const scene = SCENES[name];
  const page = await openGame(browser, name, scene.size);
  await stage(page, scene);
  // To look at the models: still where they are, facing the camera.
  if (scene.freeze) await page.evaluate(() => { const { world } = window.lamiera.game; world.step = () => world.zombies.forEach((z) => { z.facing = Math.PI / 2; }); });
  const { width, height } = page.viewportSize();
  await page.mouse.move(width * 0.34, height * 0.5);
  await page.waitForTimeout(scene.zombies ? 1500 : 2600);
  await page.screenshot({ path: `${out}/${name}.png` });
  await page.context().close();
}

const browser = await launch();
const queue = only.length > 0 ? only : Object.keys(SCENES);
const worker = async () => { while (queue.length > 0) await shoot(browser, queue.shift()); };
await Promise.all([worker(), worker(), worker()]);
await browser.close();
