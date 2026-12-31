// Checks every screen at every window size CrazyGames lists: texts that are too small, squeezed, cut or overlapping, panels one over the other.
// Usage: node tools/audit.mjs [scene ...]  (needs `npm run dev`). Images of the smallest window in shots/audit/.
import { mkdirSync } from 'node:fs';
import { launch, openGame } from './lib.mjs';
import { stage } from './stage.mjs';

/** https://docs.crazygames.com/requirements/gameplay/, read on 26 December 2026. */
const SIZES = [[800, 450], [821, 462], [907, 510], [1077, 606], [1080, 607], [1216, 684], [1280, 720], [1366, 768], [1536, 864], [1920, 1080]];
/** Their minimum height for a text, in pixels, and how far a text may be squeezed to fit its box. */
const LIMITS = { px: 11, squeeze: 0.72 };
const OUT = 'shots/audit';
mkdirSync(OUT, { recursive: true });

const base = { hour: 10, base: true, at: [48.5, 59.9], gear: true };
const SCENES = {
  title: { play: false, filled: true },
  newcomer: { hour: 8, at: [46.5, 56.5], tutorial: true },
  hud: { ...base, day: 6, map: true, plan: { kind: 'pincer', sides: ['east', 'west'], size: 24, known: true, waves: [['walker', 'walker', 'brute', 'runner'], ['runner', 'bloated'], ['saboteur', 'screamer']] } },
  horde: { ...base, hour: 23, zombies: 12, map: true },
  hordeLast: { ...base, hour: 23, zombies: 2, plan: { kind: 'normal', sides: ['west'], size: 12, waves: [] }, map: true },
  craft: { ...base, screen: 'craft' },
  invent: { ...base, screen: 'invent' },
  bag: { ...base, screen: 'bag' },
  crate: { ...base, open: 'crate' },
  build: { ...base, build: 'defense' },
  menu: { ...base, at: [46.5, 62], build: 'build', menu: true },
  storesNear: { hour: 10, base: true, at: [47.5, 62], build: 'living', held: 'crate', stores: [[51, 59, { wood: 24, nails: 30 }], [51, 57, { wood: 60, scrap: 15 }], [38, 60, { wood: 9 }]] },
  storesFar: { hour: 10, base: true, build: 'living', held: 'crate', at: [48.5, 61.5], stores: [[51, 59, { scrap: 5 }], [37, 58, { nails: 12, wood: 40 }], [37, 64, { wood: 9 }]] },
  storesCraft: { hour: 10, base: true, at: [47.5, 62], screen: 'invent', stores: [[51, 59, { wood: 24, nails: 30 }], [51, 57, { wood: 60, scrap: 15 }], [38, 60, { wood: 9 }]] },
  storesRecipe: { hour: 10, base: true, screen: 'craft', at: [48.5, 61.5], stores: [[51, 59, { cloth: 5 }], [37, 58, { scrap: 12, wood: 40 }], [37, 64, { wood: 9 }]] },
  areaMenu: { ...base, at: [46.5, 62], build: 'leisure', menu: [43, 57] },
  areaCrate: { ...base, at: [46.5, 62], build: 'living', menu: [51, 59] },
  areaHeld: { ...base, at: [46.5, 62], build: 'defense', held: 'turret' },
  missions: { ...base, screen: 'missions' },
  medals: { ...base, screen: 'missions', tab: 'medals', missions: { xp: 1330, medals: { slayer: 1200, brawler: 130, trapper: 44, builder: 812, explorer: 61, bastion: 12, lumberjack: 15, cook: 104, survivor: 9 } } },
  crateReady: { ...base, screen: 'missions', missions: { daily: 'done' } },
  prizes: { ...base, build: 'decor', missions: { won: 4 } },
  pause: { ...base, screen: 'pause' },
  map: { ...base, map: true, open: 'map' },
  snake: { ...base, open: 'snake' },
  breaker: { ...base, open: 'breaker' },
  report: { day: 7, hour: 6.2, base: true, at: [36.8, 63.5], gear: true, report: { slain: { player: 9, turret: 12, spikes: 6, bloated: 2, ballista: 1 }, absorbed: { woodwall: 1240, loophole: 310, wooddoor: 80 }, lost: { woodwall: 3, spikes: 2, barbedwire: 1 }, hurt: 34, spoils: 9 } },
  dead: { hour: 20, dead: true },
  deadFire: { hour: 20, dead: 'fire' },
  deadHorde: { hour: 23, zombies: 4, dead: 'walker' },
  vanguard: { day: 1, hour: 15, map: true },
  // The longest names a weapon can have. `hover` rests the mouse on the third one.
  longHud: { ...base, longGear: true, hover: true },
  longHorde: { ...base, hour: 23, zombies: 2, longGear: true },
  longBag: { ...base, screen: 'bag', longGear: true },
  longCrate: { ...base, open: 'crate', longGear: true, hover: true },
  longInvent: { ...base, screen: 'invent', invent: ['scattergun', 'padded', 'drum'] },
  longCoil: { ...base, screen: 'invent', invent: ['coilgun', 'padded', 'incendiary'] },
};

/** What `stage` does not know: maps, screens opened from an object, filled slots. */
const extras = (page, scene) => page.evaluate(async (s) => {
  const { game } = window.lamiera;
  const { world } = game;
  // A minigame needs power, which comes with the first steps of the world, and nobody around.
  world.zombies = world.zombies.filter((z) => z.horde);
  if (s.open) await new Promise((done) => { setTimeout(done, 600); });
  if (s.map) { world.player.bag.add('map', 1); world.player.bag.add('marker', 4); }
  if (s.filled) { const { serialize } = await import('/src/domain/save.ts'); [0, 1, 2].forEach((slot) => { game.saves.store(slot, serialize(world)); }); game.saves.suspend(1, serialize(world)); }
  if (s.longGear) {
    const { Gear } = await import('/src/domain/model/Gear.ts');
    const longest = [['coilgun', 'padded', 'drum'], ['scattergun', 'padded', 'silencer'], ['scattergun', 'padded', 'drum'], ['scattergun', 'padded', 'incendiary'], ['coilgun', 'frame', 'silencer']];
    world.player.gears.splice(0, Infinity, ...longest.map((parts) => new Gear('ranged', parts, 5)));
  }
  if (s.invent) { game.screen.blueprint = 'ranged'; game.screen.choice.ranged = s.invent; }
  if (s.open === 'map') game.toggleMap();
  else if (s.open === 'crate') world.events.emit('openStorage', { structure: [...world.structures.values()].find((x) => x.defId === 'crate' && !x.wild) });
  else if (s.open) world.events.emit('openMinigame', { id: s.open, structure: [...world.structures.values()].find((x) => x.defId === (s.open === 'snake' ? 'computer' : 'arcade')) });
}, scene);

/** Notes what each frame draws. A veil over the whole screen makes what lies under it irrelevant, and so does a plate over a whole text. */
const watch = (page) => page.evaluate(() => {
  const { ui } = window.lamiera.game;
  const { text, block, plate, begin, end, cell, button, icon } = ui;
  let frame;
  // Whatever can hold a text, in drawing order: a text belongs to the last one drawn where it is anchored.
  let holders = [];
  // The part of a list that is out of view holds nothing.
  const holding = (b) => { if (!ui.clip) holders.push({ x: b.x, y: b.y, w: b.w, h: b.h }); };
  const clean = () => { frame = { texts: [], boxes: [], gears: [] }; holders = []; };
  ui.cell = (b, ...rest) => { holding(b); return cell.call(ui, b, ...rest); };
  ui.button = (b, ...rest) => { holding(b); return button.call(ui, b, ...rest); };
  ui.icon = (id, x, y, ...rest) => { if (id.startsWith('g:')) frame.gears.push([x, y]); icon.call(ui, id, x, y, ...rest); };
  ui.begin = () => { clean(); begin.call(ui); };
  ui.end = () => { end.call(ui); window.lastFrame = frame; };
  ui.block = (b) => { if (b.w >= ui.w - 1 && b.h >= ui.h - 1) clean(); else if (!ui.clip) frame.boxes.push({ ...b }); block.call(ui, b); };
  // A tooltip (a plate that does not block) covers for a moment whatever it touches; any other plate must cover a text entirely or not at all.
  const covers = (b, t, passing) => (passing ? t.x < b.x + b.w && t.x + t.w > b.x && t.y < b.y + b.h && t.y + t.h > b.y : t.x >= b.x && t.y >= b.y && t.x + t.w <= b.x + b.w && t.y + t.h <= b.y + b.h);
  ui.plate = (b, ...rest) => { frame.texts = frame.texts.filter((t) => !covers(b, t, rest[0] === false)); holding(b); plate.call(ui, b, ...rest); };
  ui.text = (value, x, y, style = {}) => {
    const natural = text.call(ui, value, x, y, style);
    const { size = 20, align = 'left', max = Infinity, alpha = 1 } = style;
    const w = Math.min(natural, max);
    const left = x - w * { left: 0, center: 0.5, right: 1 }[align];
    const anchor = { left: left + 1, center: left + w / 2, right: left + w - 1 }[align];
    const holder = holders.findLast((b) => anchor >= b.x && anchor <= b.x + b.w && y >= b.y && y <= b.y + b.h) ?? null;
    if (value.trim() && alpha > 0.05) frame.texts.push({ value, x: left, y: y - size * 0.36, w, h: size * 0.72, size, squeeze: w / natural, clipped: ui.clip !== null, holder });
    return natural;
  };
});

const inspect = (page, limits) => page.evaluate(({ px, squeeze }) => {
  const { ui } = window.lamiera.game;
  const { texts, boxes } = window.lastFrame;
  const crossing = (a, b, slack) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > slack && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > slack;
  const inside = (a, b) => a.x >= b.x - 1 && a.y >= b.y - 1 && a.x + a.w <= b.x + b.w + 1 && a.y + a.h <= b.y + b.h + 1;
  const out = (b) => b.x < -1 || b.y < -1 || b.x + b.w > ui.w + 1 || b.y + b.h > ui.h + 1;
  const found = [];
  texts.forEach((t, i) => {
    if (t.size * ui.scale < px) found.push(`piccolo ${(t.size * ui.scale).toFixed(1)} px: ${t.value}`);
    if (t.squeeze < squeeze) found.push(`schiacciato al ${Math.round(t.squeeze * 100)}%: ${t.value}`);
    if (!t.clipped && t.holder && !inside(t, t.holder)) found.push(`esce dal suo riquadro: ${t.value}`);
    if (!t.clipped && out(t)) found.push(`fuori dallo schermo: ${t.value}`);
    if (!t.clipped) texts.slice(i + 1).filter((o) => !o.clipped && crossing(t, o, 2)).forEach((o) => found.push(`sovrapposti: "${t.value}" e "${o.value}"`));
  });
  // Tabs sit astride the top edge of their panel on purpose.
  const tab = (o, b) => o.x >= b.x && o.x + o.w <= b.x + b.w && o.y < b.y;
  boxes.forEach((b, i) => {
    if (out(b)) found.push(`riquadro fuori dallo schermo: ${[b.x, b.y, b.w, b.h].map(Math.round)}`);
    boxes.slice(i + 1).filter((o) => crossing(b, o, 2) && !inside(b, o) && !inside(o, b) && !tab(o, b) && !tab(b, o)).forEach((o) => found.push(`riquadri sovrapposti: ${[b.x, b.y, b.w, b.h].map(Math.round)} e ${[o.x, o.y, o.w, o.h].map(Math.round)}`));
  });
  return [...new Set(found)];
}, limits);

/** The mouse on the third tool: its name comes up in a small panel. */
async function restOnGear(page) {
  const at = await page.evaluate(() => {
    const { ui } = window.lamiera.game;
    const [x, y] = window.lastFrame.gears[2];
    return [x * ui.scale, y * ui.scale];
  });
  await page.mouse.move(...at);
  await page.evaluate(() => new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); }));
}

const problems = new Map();
async function audit(browser, name) {
  const scene = SCENES[name];
  const page = await openGame(browser, name, { width: 1280, height: 720 });
  await stage(page, scene);
  await extras(page, scene);
  await watch(page);
  await page.waitForTimeout(1400);
  // Nothing moves while the window changes, and passing messages are not part of the layout.
  await page.evaluate(() => { const { game } = window.lamiera; game.world.step = () => undefined; game.hud.notify = () => undefined; game.hud.clear(); });
  if (scene.open && await page.evaluate(() => window.lamiera.game.screen === null)) throw new Error('la schermata non si è aperta');
  for (const language of ['it', 'en']) {
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(([w, h]) => { const { ui } = window.lamiera.game; return Math.abs(ui.w * ui.scale - w) < 1 && Math.abs(ui.h * ui.scale - h) < 1; }, [width, height]);
      await page.evaluate(() => new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); }));
      if (scene.hover) await restOnGear(page);
      for (const what of await inspect(page, LIMITS)) { const key = `${name} ${language}: ${what}`; problems.set(key, [...(problems.get(key) ?? []), `${width}×${height}`]); }
      if (width === 800) await page.screenshot({ path: `${OUT}/${name}-${language}.png` });
    }
    await page.evaluate(() => window.lamiera.game.switchLanguage());
  }
  await page.context().close();
}

const wanted = process.argv.slice(2);
const queue = Object.keys(SCENES).filter((name) => wanted.length === 0 || wanted.includes(name));
const browser = await launch();
const worker = async () => { while (queue.length > 0) { const name = queue.shift(); await audit(browser, name).catch((error) => problems.set(`${name}: ${error.message.split('\n')[0]}`, ['-'])); } };
await Promise.all([worker(), worker(), worker(), worker()]);
await browser.close();
problems.forEach((sizes, what) => console.log(`FAIL ${what}  [${sizes.join(' ')}]`));
console.log(problems.size === 0 ? 'Tutte le schermate a posto a ogni misura' : `Da sistemare: ${problems.size}`);
process.exitCode = problems.size === 0 ? 0 : 1;
