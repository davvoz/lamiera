// The three covers CrazyGames asks for, taken from the game itself. Usage: node tools/covers/covers.mjs  (needs `npm run dev`)
// https://docs.crazygames.com/requirements/game-covers/: only the title as text, no borders, the same style on all three.
import { mkdirSync } from 'node:fs';
import { launch, openGame } from '../lib.mjs';

const OUT = 'marketing/covers';
mkdirSync(OUT, { recursive: true });

/** The hero at the barricade, at sunset, with the horde behind. */
const SCENE = {
  hour: 19.75, at: [57.5, 56.5], clear: 15,
  foes: [['colossus', 1.6, -9.5], ['brute', -4.6, -8.5], ['bloated', 5, -8], ['walker', -2.6, -6.6], ['runner', 1.2, -6.8], ['walker', 3.2, -6.2], ['walker', -4.6, -5.8], ['walker', 6.6, -6.6], ['walker', -7, -8], ['runner', -1, -9.6], ['walker', 3.6, -10.5], ['walker', -8, -11], ['screamer', 7.5, -11], ['walker', -3, -12], ['walker', 0, -14], ['walker', 5, -14], ['walker', -5.5, -14.5], ['walker', 9, -13]],
  things: [['firebarrel', -3, -2], ['firebarrel', 3, -3], ...[-7, -6, -5, -4, 4, 5, 6, 7].map((x) => ['spikes', x, -4]), ['scrapwall', -7, -2], ['scrapwall', -6, -2], ['scrapwall', 6, -2], ['scrapwall', 7, -2], ['turret', 4, -2]],
};
const AIM = [-0.7, 2.6];
/** `title`: centre and size, as shares of the image. */
const COVERS = [
  { file: 'cover-1920x1080.png', width: 1920, height: 1080, shot: { eye: [1.35, 1.75, 3.9], look: [0.75, 1.62, -4], fov: 42 }, title: [0.5, 0.155, 0.152] },
  { file: 'cover-800x1200.png', width: 800, height: 1200, shot: { eye: [0.55, 1.7, 3.9], look: [0.3, 1.55, -4], fov: 50 }, title: [0.5, 0.135, 0.205] },
  { file: 'cover-800x800.png', width: 800, height: 800, shot: { eye: [0.75, 1.75, 4], look: [0.4, 1.8, -4], fov: 45 }, title: [0.5, 0.135, 0.198] },
];

async function shoot(browser, { file, width, height, shot, title }) {
  const page = await openGame(browser, file, { width, height }, 'en-US');
  await page.evaluate(async ({ scene, camera, size, aim, lettering }) => {
    const recorder = await import('/tools/covers/recorder.js');
    const { build } = await import('/tools/covers/scenes.js');
    recorder.takeOver();
    build(scene);
    recorder.frameAs(camera, ...size, 2);
    recorder.play(1.5, { aim });
    recorder.title(...lettering);
  }, { scene: SCENE, camera: shot, size: [width, height], aim: AIM, lettering: title });
  await page.screenshot({ path: `${OUT}/${file}` });
  console.log(`${OUT}/${file}`);
  await page.context().close();
}

const browser = await launch();
await Promise.all(COVERS.map((cover) => shoot(browser, cover)));
await browser.close();
