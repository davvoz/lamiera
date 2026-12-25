// Personaggi da vicino, di fronte e di schiena. Uso: node tools/figures.mjs <cartella> [hero walker ...]  (serve `npm run dev`)
import { mkdirSync } from 'node:fs';
import { launch, openGame } from './lib.mjs';
import { stage } from './stage.mjs';

const [out = 'shots', ...only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

/** `near`: distanza della telecamera; `look`: uno per individuo, sceglie variante e colori. */
const SETS = {
  hero: { near: 3.9, gear: false },
  heroMelee: { near: 3.9, gear: 0 },
  heroGun: { near: 3.9, gear: 2, aim: true },
  heroLow: { near: 3.9, gear: 2 },
  heroRun: { near: 3.9, gear: 0, run: 5.4 },
  walkers: { near: 8.5, kinds: Array(6).fill('walker') },
  specials: { near: 8.5, kinds: ['runner', 'runner', 'screamer', 'saboteur', 'bloated'] },
  giants: { near: 9.5, kinds: ['walker', 'brute', 'colossus'] },
  strikes: { near: 8.5, kinds: ['walker', 'walker', 'runner', 'screamer', 'saboteur'], attack: true },
  walking: { near: 8.5, kinds: ['walker', 'walker', 'runner', 'runner', 'saboteur'], walk: true },
  fallen: { near: 8.5, kinds: Array(6).fill('walker'), slain: true, pitch: 0.9 },
};

async function shoot(browser, name) {
  const set = SETS[name];
  const page = await openGame(browser, name, { width: 1600, height: 800 });
  await stage(page, { hour: 10.5, at: [58.5, 53], gear: true });
  await page.evaluate(async (set) => {
    const { Zombie } = await import('/src/domain/model/Zombie.ts');
    const { view, game } = window.lamiera;
    const { world } = game;
    const { player } = world;
    [...world.nodes.values()].filter((n) => Math.hypot(n.x - player.x, n.y - player.y) < 9).forEach((n) => world.removeNode(n));
    world.zombies.length = 0;
    player.equipped = typeof set.gear === 'number' ? set.gear : -1;
    if (set.aim) player.guard = 99;
    if (set.run) player.vx = set.run;
    const kinds = set.kinds ?? [];
    let gap = kinds.includes('colossus') ? 2 : 1.35;
    kinds.forEach((kind, i) => {
      const wanted = kinds.slice(0, i).filter((k) => k === kind).length;
      let look = 0.013 + i * 0.151;
      while (Math.floor(look * 997) % 12 !== wanted || Math.floor(look * 1009) % 8 !== (i * 3 + 1) % 8) look = (look + 0.0007) % 1;
      const z = new Zombie(i + 1, kind, player.x + (i - (kinds.length - 1) / 2) * gap, player.y, true, look % 1);
      if (set.attack) z.attack = [0.25, 0.4, 0.55, 0.7, 0.4][i];
      if (set.walk) { z.vx = 0; z.vy = z.def.speed; z.stride = i * 0.35; }
      world.zombies.push(z);
    });
    const [px, py] = [player.x, player.y];
    if (kinds.length > 0) player.y += 40;
    world.step = () => {};
    if (set.slain) world.zombies.splice(0).forEach((z) => world.events.emit('zombieDied', { zombie: z, angle: -Math.PI / 2 }));
    window.turnAll = (facing) => { world.zombies.forEach((z) => { z.facing = facing; }); player.facing = facing; if (set.walk) world.zombies.forEach((z) => { z.vx = Math.cos(facing) * z.def.speed; z.vy = Math.sin(facing) * z.def.speed; }); if (set.run) { player.vx = Math.cos(facing) * set.run; player.vy = Math.sin(facing) * set.run; } };
    view.rig.update = () => {
      const pitch = set.pitch ?? 0.32;
      view.rig.focus.set(px, 0, py);
      view.stage.camera.position.set(px, 1 + Math.sin(pitch) * set.near, py + Math.cos(pitch) * set.near);
      view.stage.camera.lookAt(px, set.slain ? 0.2 : 0.95, py);
      view.stage.camera.updateMatrixWorld();
    };
    const hidden = document.querySelectorAll('canvas')[1];
    hidden.style.opacity = '0';
  }, set);
  for (const [label, facing] of [['front', Math.PI / 2 - 0.45], ['back', -Math.PI / 2 - 0.5]]) {
    if (set.slain && label === 'back') continue;
    await page.evaluate((f) => window.turnAll(f), facing);
    await page.waitForTimeout(label === 'front' ? 700 : 250);
    await page.screenshot({ path: `${out}/fig-${name}-${label}.png` });
  }
  await page.context().close();
}

const browser = await launch();
const queue = only.length > 0 ? only : Object.keys(SETS);
const worker = async () => { while (queue.length > 0) await shoot(browser, queue.shift()); };
await Promise.all([worker(), worker(), worker()]);
await browser.close();
