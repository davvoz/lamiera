// Screenshots of the real game. Usage: node tools/shots.mjs <folder> [scene...]  (needs `npm run dev`)
import { mkdirSync } from 'node:fs';
import { launch, openGame } from './lib.mjs';
import { stage } from './stage.mjs';

const [out = 'shots', ...only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

/** A ring of trenches, one side for each content, with a bridge; around it walls, mixer, carts and tiles still to dig. */
const ditch = (state, x, y, w, h = 1) => Array.from({ length: w * h }, (_, i) => ['trench', x + (i % w), y + Math.floor(i / w), 0, state]);
const WATER = [0.9, 0, false];
const EARTH = [
  ...ditch([0, 0, false], -7, -4, 5), ...ditch(WATER, -2, -4, 8), ...ditch(WATER, 5, -3, 1, 3), ...ditch([0, 0.8, false], -7, 3, 5), ...ditch([0, 0.9, true], 0, 3, 6), ...ditch([0, 0.9, true], 5, 2, 1, 1),
  ['woodfloor', 1, -4], ['metalfloor', 2, -4],
  ...['earthwall', 'sandbags', 'newbrick', 'concretewall', 'reinforced'].flatMap((id, i) => [[id, -8 + i * 3, -6], [id, -7 + i * 3, -6]]),
  ['mixer', 2, 0], ['cart', 3, 1, 0], ['cart', -4, 0, 1], ...[0, 1, 2, 3].map((i) => ['digdirt', -6 + i, 1]), ...[0, 1].map((i) => ['diggrass', -2 + i, 1]),
];
const SCENES = {
  trench: { hour: 10, weather: 'clear', at: [60.5, 58.5], earth: EARTH, freeze: true, foes: [['walker', 0.6, -3.6], ['brute', 5, -1.6], ['walker', -4, -3.5], ['runner', 1.5, -3.9]] },
  trenchNight: { hour: 23, weather: 'clear', at: [60.5, 58.5], earth: EARTH, cart: 60, freeze: true, foes: [['walker', 1.6, 3.4], ['brute', 3.4, 3.4], ['walker', -4, -3.5]] },
  buildTrench: { hour: 10, weather: 'clear', base: true, at: [46.5, 64.5], build: 'defense', gear: true },
  prizes: { hour: 11, weather: 'clear', at: [60.5, 58.5], earth: [['throne', -3, -1], ['discoball', -1, -2], ['aquarium', 1, -1], ['phoenix', 4, -1]] },
  prizesNight: { hour: 23, weather: 'clear', at: [60.5, 58.5], earth: [['throne', -3, -1], ['discoball', -1, -2], ['aquarium', 1, -1], ['phoenix', 4, -1]] },
  missions: { hour: 10, base: true, at: [48.5, 59.9], screen: 'missions' },
  medals: { hour: 10, base: true, at: [48.5, 59.9], screen: 'missions', tab: 'medals', missions: { xp: 1330, medals: { slayer: 1200, brawler: 130, trapper: 44, builder: 812, explorer: 61, bastion: 12, lumberjack: 15, cook: 104, survivor: 9 } } },
  missionsReady: { hour: 10, base: true, at: [48.5, 59.9], screen: 'missions', missions: { daily: 'done' } },
  missionsHud: { hour: 10, at: [46.5, 56.5], missions: { daily: 'done' } },
  title: { play: false },
  day: { hour: 9 },
  noon: { hour: 13, at: [60, 41] },
  station: { hour: 17.8, at: [70, 38] },
  baseDay: { hour: 16.5, base: true, at: [46.5, 56.5] },
  baseNight: { hour: 22.6, base: true, at: [46.5, 61.6], torch: true },
  horde: { hour: 23, base: true, at: [36.8, 58.5], zombies: 26, gear: true, torch: true, walls: 'scrapwall' },
  hordeLast: { hour: 23, base: true, at: [36.8, 58.5], zombies: 2, plan: { kind: 'normal', sides: ['west'], size: 12, waves: [] }, gear: true, torch: true, walls: 'scrapwall' },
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
  areaCrate: { hour: 10, weather: 'clear', base: true, at: [46.5, 62], build: 'living', gear: true, held: 'crate' },
  areaTurret: { hour: 10, weather: 'clear', base: true, at: [46.5, 62], build: 'defense', gear: true, held: 'turret' },
  areaMenu: { hour: 10, weather: 'clear', base: true, at: [46.5, 62], build: 'living', gear: true, menu: [51, 59] },
  areaNight: { hour: 23, weather: 'clear', base: true, at: [46.5, 62], build: 'power', gear: true, held: 'pole' },
  storesNear: { hour: 10, weather: 'clear', base: true, at: [47.5, 62], build: 'living', held: 'crate', stores: [[51, 59, { wood: 24, nails: 30 }], [51, 57, { wood: 60, scrap: 15 }], [38, 60, { wood: 9 }]] },
  storesFar: { hour: 10, weather: 'clear', base: true, build: 'living', held: 'crate', at: [48.5, 61.5], stores: [[51, 59, { scrap: 5 }], [37, 58, { nails: 12, wood: 40 }], [37, 64, { wood: 9 }]] },
  storesCraft: { hour: 10, base: true, at: [47.5, 62], screen: 'invent', stores: [[51, 59, { wood: 24, nails: 30 }], [51, 57, { wood: 60, scrap: 15 }], [38, 60, { wood: 9 }]] },
  storesRecipe: { hour: 10, base: true, screen: 'craft', at: [48.5, 61.5], stores: [[51, 59, { cloth: 5 }], [37, 58, { scrap: 12, wood: 40 }], [37, 64, { wood: 9 }]] },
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
