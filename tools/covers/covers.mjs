// The three covers CrazyGames asks for, taken from the game itself. Usage: node tools/covers/covers.mjs [folder] [scale]  (needs `npm run dev`)
// `scale` below 1 gives quick drafts, with the bodies of the game. https://docs.crazygames.com/requirements/game-covers/: only the title as text, no borders, the same style on all three.
import { mkdirSync } from 'node:fs';
import { launch, openGame } from '../lib.mjs';

const OUT = process.argv[2] ?? 'marketing/covers';
const SCALE = Number(process.argv[3] ?? 1);
mkdirSync(OUT, { recursive: true });

const row = (id, from, to, y, ...rest) => Array.from({ length: to - from + 1 }, (_, i) => [id, from + i, y, ...rest]);
const area = (id, from, to, top, bottom) => Array.from({ length: bottom - top + 1 }, (_, i) => row(id, from, to, top + i)).flat();
const FIRE = { water: 0, fuel: 1, burning: true };
const SOUTH = Math.PI / 2;

/** A poster: the survivor fires in the foreground, the dead rush in from the left under the colossus, the shelter to defend is behind them on the right. */
const SCENE = {
  hour: 22, at: [57.5, 58.5], clear: 26, bare: 4, peaceful: true,
  things: [
    ...area('scrapwall', 1, 5, -8, -7), ['metaldoor', 2, -6], ['scrapwall', 1, -6], ['loophole', 3, -6], ['scrapwall', 4, -6], ['scrapwall', 5, -6],
    ...area('scraproof', 1, 5, -8, -6), ...row('stringlights', 1, 5, -5), ['turret', 1, -4], ['batterybank', 7, -8], ['generator', 7, -10], ['pole', 6, -8],
    ...row('trench', -12, -2, -7, 0, FIRE),
  ],
  foes: [
    ['runner', -1.9, -0.25, { facing: 0.75, attack: 0.62 }], ['walker', -2.75, -0.8, { facing: 0.7, attack: 0.25 }], ['screamer', -1.75, -1.7, { facing: SOUTH - 0.5, attack: 0.3 }],
    ['runner', -0.95, -1.15, { facing: SOUTH - 0.25, attack: 0.66 }], ['walker', -3.7, -1.7, { facing: 0.8 }], ['walker', -3.4, -3.4, { facing: 0.9 }], ['walker', -4.8, -3, { facing: 0.9 }], ['walker', -5.6, -4.6, { facing: 0.8 }], ['walker', -2.6, -5, { facing: 1.2 }],
  ],
};
const BODIES = [['hero', 0.55], ['runner', 0.9], ['walker', 0.9], ['screamer', 0.9], ['colossus', 0.9]];
const FACING = SOUTH + 0.85;
const LIGHT = {
  key: ['#cfd8ff', 1.25, [0.5, 0.7, 1]], sky: '#4a5cff', ground: '#c03a30', ambient: 0.8,
  rims: [['#ff7a20', 6, [-0.8, 0.5, -1]], ['#28b8ff', 5, [1, 0.4, -0.6]]],
  lamps: [['#ff9a40', 9, 5, [-1.5, 1.6, 0.6]]],
};
const SKY = { stops: [[0, '#2a0f5e'], [0.28, '#8f1d6a'], [0.5, '#f0442a'], [0.72, '#ff9a1f'], [0.85, '#ffd34a']], fog: '#e0602a', thickness: 0.012, saturation: 1.25, exposure: 1.15 };
const SHOT = { barrel: 0.75, sparks: 90 };
const colossus = (x, y) => ['colossus', x, y, { facing: SOUTH + 0.1, attack: 0.07 }];
/** `giant`: where the colossus is, as close as the title allows; `title`: centre, size and tilt; `sun`: centre and radius; `blast`: size. All as shares of the image. */
const COVERS = [
  { file: 'cover-1920x1080.png', width: 1920, height: 1080, giant: [-0.35, -3.1], camera: { eye: [-0.75, 1.15, 1.75], look: [-0.7, 1.5, 0], fov: 55 }, title: [0.5, 0.155, 0.135, -0.03], sun: [0.56, 0.5, 0.13], blast: 0.05 },
  { file: 'cover-800x1200.png', width: 800, height: 1200, giant: [-0.6, -1.75], camera: { eye: [-0.65, 1.05, 1.85], look: [-0.47, 1.72, 0], fov: 68 }, title: [0.5, 0.13, 0.205, -0.05], sun: [0.55, 0.42, 0.24], blast: 0.09 },
  { file: 'cover-800x800.png', width: 800, height: 800, giant: [-0.45, -2.5], camera: { eye: [-0.65, 1.1, 1.8], look: [-0.52, 1.6, 0], fov: 60 }, title: [0.5, 0.14, 0.2, -0.045], sun: [0.55, 0.48, 0.2], blast: 0.08 },
];

async function shoot(browser, { file, width, height, giant, camera, title, sun, blast }) {
  const size = [width, height].map((side) => Math.round(side * SCALE));
  const page = await openGame(browser, file, { width: size[0], height: size[1] }, 'en-US');
  await page.evaluate(async (o) => {
    const recorder = await import('/tools/covers/recorder.js');
    const poster = await import('/tools/covers/poster.js');
    const { build } = await import('/tools/covers/scenes.js');
    recorder.takeOver();
    if (o.bodies) poster.refine(o.bodies);
    build(o.scene);
    poster.strikePose(o.facing);
    recorder.frameAs(o.camera, ...o.size, 2);
    recorder.play(1.5);
    poster.relight(o.light);
    poster.paintSky(o.sky);
    poster.develop(o.shot);
  }, { scene: { ...SCENE, foes: [...SCENE.foes, colossus(...giant)] }, bodies: SCALE < 1 ? null : BODIES, facing: FACING, camera, size, light: LIGHT, sky: { ...SKY, sun }, shot: { ...SHOT, title, blast } });
  await page.screenshot({ path: `${OUT}/${file}` });
  console.log(`${OUT}/${file}`);
  await page.context().close();
}

const browser = await launch();
await Promise.all(COVERS.map((cover) => shoot(browser, cover)));
await browser.close();
