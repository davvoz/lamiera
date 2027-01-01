// Test game with real keyboard and mouse. Usage: node tools/playtest.mjs [giorno|costruzione|svago|mouse|ordini|comandi|portatile|tutorial|vigilia|mattino|mappa|fabbrica|cassa|tutto|partite|lingua|scavo|missioni|grafica|orda ...]  (needs `npm run dev`)
// The domain is only read to know where to go; whatever is "given" for brevity is declared in the names of the steps.
import { mkdirSync } from 'node:fs';
import { launch, openGame, sculpted, toEmptyTitle } from './lib.mjs';
import { stage } from './stage.mjs';

mkdirSync('shots', { recursive: true });
const failures = [];
const check = (name, ok, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${detail}`); if (!ok) failures.push(name); };
const wait = (page, ms) => page.waitForTimeout(ms);
const read = (page, fn, arg) => page.evaluate(fn, arg);

/** Records where the interface draws buttons and icons, so that the mouse can reach them. */
const watchUi = (page) => read(page, () => {
  const { ui } = window.lamiera.game;
  window.spots = new Map();
  const note = (key, x, y) => window.spots.set(key, { x: x * ui.scale, y: y * ui.scale, at: performance.now() });
  const { button, icon, text } = ui;
  // On the title the rank badge is a number too: the slots are the ones on the left.
  ui.text = (value, x, y, ...rest) => { note(`t:${value}`, x, y); if (x < ui.w / 4) note(`slot:${value}`, x, y); return text.call(ui, value, x, y, ...rest); };
  ui.button = (b, label, ...rest) => { note(label, b.x + b.w / 2, b.y + b.h / 2); return button.call(ui, b, label, ...rest); };
  ui.icon = (id, x, y, ...rest) => { note(id, x, y); return icon.call(ui, id, x, y, ...rest); };
});
async function click(page, key) {
  await page.waitForFunction((k) => performance.now() - (window.spots.get(k)?.at ?? -1e9) < 200, key, { timeout: 4000 }).catch(() => { throw new Error(`"${key}" non è sullo schermo`); });
  const spot = await read(page, (k) => window.spots.get(k), key);
  await page.mouse.move(spot.x, spot.y);
  await wait(page, 60);
  await page.mouse.down();
  await wait(page, 50);
  await page.mouse.up();
  await wait(page, 120);
}
const screenOf = (page, x, y, h = 0) => read(page, ([a, b, c]) => { const p = window.lamiera.view.rig.toScreen(a, c, b); return { x: p.x, y: p.y }; }, [x, y, h]);

/** At the start of a game the view glides towards the character: before clicking anything in the world, wait for it to stop. */
const settled = (page) => page.waitForFunction(() => {
  const { world, view } = window.lamiera.game;
  return Math.hypot(view.rig.focus.x - world.player.x, view.rig.focus.z - world.player.y) < 0.02;
}, null, { timeout: 5000 });
/** Walks towards a point by pressing WASD; if it gets stuck, it sidesteps for a moment. */
async function walk(page, target, near, limit = 6000) {
  const held = new Set();
  const end = Date.now() + limit;
  let there = false;
  let last = { x: 0, y: 0 };
  let stuck = 0;
  let sidestep = 0;
  while (Date.now() < end && !there) {
    const me = await read(page, () => { const { x, y } = window.lamiera.game.world.player; return { x, y }; });
    const [dx, dy] = [target.x - me.x, target.y - me.y];
    there = Math.hypot(dx, dy) < near;
    stuck = Math.hypot(me.x - last.x, me.y - last.y) < 0.02 ? stuck + 1 : 0;
    last = me;
    if (stuck > 8) { sidestep = 14; stuck = 0; }
    sidestep -= 1;
    const [gx, gy] = sidestep > 0 ? [-dy, dx] : [dx, dy];
    const want = new Set(there ? [] : [gx > 0.25 && 'KeyD', gx < -0.25 && 'KeyA', gy > 0.25 && 'KeyS', gy < -0.25 && 'KeyW'].filter(Boolean));
    for (const key of held) if (!want.has(key)) { await page.keyboard.up(key); held.delete(key); }
    for (const key of want) if (!held.has(key)) { await page.keyboard.down(key); held.add(key); }
    await wait(page, 25);
  }
  for (const key of held) await page.keyboard.up(key);
  return there;
}
const nearest = (page, item, skip, pick) => read(page, ([id, skipped, pickable]) => {
  const { player, nodes } = window.lamiera.game.world;
  return [...nodes.values()].filter((n) => Boolean(n.def.pick) === pickable && n.def.yields[id] && !skipped.includes(n.id)).map((n) => ({ id: n.id, x: n.x, y: n.y, d: Math.hypot(n.x - player.x, n.y - player.y), what: n.defId })).sort((a, b) => a.d - b.d)[0] ?? null;
}, [item, skip, pick]);
const count = (page, id) => read(page, (i) => window.lamiera.game.world.player.bag.count(i), id);

/** To understand a failed check: where the character is, which order it is carrying out and who is around. */
const trail = (page) => read(page, () => {
  const { player, orders, zombies } = window.lamiera.game.world;
  const { current } = orders;
  const target = current && { kind: current.kind, what: current.target.defId ?? current.target.kind, x: current.target.x, y: current.target.y };
  return JSON.stringify({ at: [player.x, player.y].map((v) => Number(v.toFixed(1))), order: target, task: player.task?.kind, health: Math.round(player.vitals.health), energy: Math.round(player.vitals.energy), zombies: zombies.map((z) => Math.hypot(z.x - player.x, z.y - player.y)).filter((d) => d < 12).map(Math.round) });
});

async function gather(page, item, goal, limit) {
  const skip = [];
  const end = Date.now() + limit;
  while (await count(page, item) < goal && Date.now() < end) {
    const node = await nearest(page, item, skip, true);
    if (!node) break;
    if (await walk(page, node, 0.9, 2200 + node.d * 450)) { const p = await screenOf(page, node.x, node.y); await page.mouse.move(p.x, p.y); await wait(page, 60); await page.mouse.click(p.x, p.y, { delay: 40 }); await wait(page, 60); }
    skip.push(node.id);
  }
  return count(page, item);
}

async function placeNear(page, icon, id) {
  await click(page, icon);
  const spot = await read(page, (def) => {
    const { building, player } = window.lamiera.game.world;
    for (let r = 2; r < 6; r++) for (let a = 0; a < 12; a++) {
      const [x, y] = [Math.floor(player.x + Math.cos(a / 2) * r), Math.floor(player.y - Math.abs(Math.sin(a / 2)) * r)];
      if (!building.problem(def, x, y, 0)) return { x: x + 0.5, y: y + 0.5 };
    }
    return null;
  }, id);
  if (!spot) return false;
  const p = await screenOf(page, spot.x, spot.y);
  await page.mouse.move(p.x, p.y);
  await wait(page, 60);
  await page.mouse.down();
  await wait(page, 50);
  await page.mouse.up();
  await wait(page, 120);
  return read(page, (def) => [...window.lamiera.game.world.structures.values()].some((s) => s.defId === def), id);
}

async function firstDay(browser) {
  const page = await openGame(browser, 'primo giorno');
  await watchUi(page);
  await click(page, 'slot:1');
  const wood = await gather(page, 'wood', 15, 25000);
  check('raccoglie legno cliccando i rami', wood >= 8, `(${wood})`);
  const scrap = await gather(page, 'scrap', 7, 16000);
  check('raccoglie rottami cliccandoli', scrap >= 7, `(${scrap})`);
  await page.keyboard.press('KeyC');
  await wait(page, 150);
  await click(page, 'Invenzioni');
  await click(page, 'Costruisci');
  await page.waitForFunction(() => window.lamiera.game.world.player.hasHammer, null, { timeout: 9000 }).catch(() => undefined);
  check('assembla il martello (2,5 s di lavoro)', await read(page, () => window.lamiera.game.world.player.hasHammer));
  await page.keyboard.press('KeyQ');
  await page.keyboard.press('KeyB');
  await wait(page, 150);
  await click(page, 'Vita');
  check('posa il falò', await placeNear(page, 's:campfire', 'campfire'));
  await page.keyboard.press('KeyB');
  // A crate gives wood too, but it gets searched first: a real tree is needed here.
  const others = await read(page, () => [...window.lamiera.game.world.nodes.values()].filter((n) => n.defId !== 'tree' && n.defId !== 'pine').map((n) => n.id));
  const tree = await nearest(page, 'wood', others, false);
  const before = await count(page, 'wood');
  await walk(page, tree, 1.3, 5000);
  const aim = await screenOf(page, tree.x, tree.y, 0.95);
  await page.mouse.move(aim.x, aim.y);
  await page.keyboard.press('Digit1');
  await page.mouse.down();
  await page.waitForFunction((n) => window.lamiera.game.world.player.bag.count('wood') > n, before, { timeout: 12000 }).catch(() => undefined);
  await page.mouse.up();
  check('abbatte un albero col mouse', await count(page, 'wood') > before, `(${before} → ${await count(page, 'wood')}) ${JSON.stringify(tree)} ${await trail(page)}`);
  await page.screenshot({ path: 'shots/play-day.png' });
  // The order to fell the tree goes on by itself: unless it is stopped, more wood arrives between saving and reloading.
  const saved = await read(page, () => { const { game } = window.lamiera; game.world.orders.cancel(); game.save(); return { wood: game.world.player.bag.count('wood'), structures: game.world.structures.size, objective: game.world.objectives.index }; });
  await page.reload();
  await page.waitForFunction(() => window.lamiera);
  const loaded = await read(page, () => { const { world } = window.lamiera.game; return { wood: world.player.bag.count('wood'), structures: world.structures.size, objective: world.objectives.index, hammer: world.player.hasHammer }; });
  check('dopo il ricaricamento ritrova tutto', loaded.hammer && loaded.wood === saved.wood && loaded.structures === saved.structures && loaded.objective === saved.objective, JSON.stringify({ saved, loaded }));
  check('nessun errore di pagina (primo giorno)', page.problems.length === 0);
  await page.context().close();
}

async function fortress(browser) {
  const page = await openGame(browser, 'costruzione');
  await stage(page, { hour: 10, at: [46.5, 56.5], gear: true });
  await watchUi(page);
  await read(page, () => { const { world } = window.lamiera.game; world.player.bag.add('wood', 200); world.player.equipped = 0; [...world.nodes.values()].filter((n) => Math.hypot(n.x - 46, n.y - 56) < 9).forEach((n) => world.removeNode(n)); });
  await page.keyboard.press('KeyB');
  await wait(page, 150);
  await click(page, 's:woodwall');
  await wait(page, 700);
  check('un muro in mano non mostra nessuna area', !await read(page, () => window.lamiera.view.areas.mesh.visible));
  const row = [await screenOf(page, 44.5, 53.5), await screenOf(page, 50.5, 53.5)];
  await page.mouse.move(row[0].x, row[0].y);
  await wait(page, 60);
  await page.mouse.down();
  await page.mouse.move(row[1].x, row[1].y, { steps: 6 });
  await wait(page, 80);
  await page.screenshot({ path: 'shots/play-drag.png' });
  await page.mouse.up();
  await wait(page, 200);
  const walls = await read(page, () => [...window.lamiera.game.world.structures.values()].filter((s) => s.defId === 'woodwall' && Math.floor(s.y) === 53 && s.rect.x >= 44 && s.rect.x <= 50).map((s) => s.rect.x).sort());
  check('sette muri con un trascinamento (materiali regalati)', walls.length === 7, `(colonne ${walls})`);
  await page.keyboard.press('KeyB');
  await wait(page, 150);
  await read(page, () => window.lamiera.game.world.addStructure('workbench', 46, 58, 0));
  await page.keyboard.press('KeyB');
  await wait(page, 150);
  const bench = await screenOf(page, 46.5, 58.5);
  const benchRot = () => read(page, () => window.lamiera.game.world.body.get(46, 58).rot);
  await page.mouse.move(bench.x, bench.y);
  await wait(page, 100);
  await page.screenshot({ path: 'shots/play-turn.png' });
  const areaShown = () => read(page, () => window.lamiera.view.areas.mesh.visible);
  check('indicando il banco si vede a terra fin dove arriva', await areaShown());
  await page.keyboard.press('KeyR', { delay: 40 });
  // Another scenario changing the graphics level holds up this page too: the result is waited for, not a fixed time.
  await page.waitForFunction(() => window.lamiera.game.world.body.get(46, 58).rot === 1, null, { timeout: 3000 }).catch(() => undefined);
  check('R gira il banco già posato (banco regalato)', await benchRot() === 1, `(${await benchRot()})`);
  await clickAt(page, 46.5, 58.5);
  await click(page, 't:Ruota');
  await click(page, 't:Ruota');
  await page.screenshot({ path: 'shots/play-menu.png' });
  check('dal menu, due clic su Ruota lo girano due volte', await benchRot() === 3, `(${await benchRot()})`);
  // As on a slow PC: the mouse reaches the button and clicks before another frame is drawn.
  await page.mouse.move(400, 300);
  await wait(page, 150);
  await read(page, () => {
    const { x, y } = window.spots.get('t:Ruota');
    const init = { clientX: x, clientY: y, button: 0, bubbles: true };
    ['mousemove', 'mousedown', 'mouseup'].forEach((type) => window.dispatchEvent(new MouseEvent(type, init)));
  });
  await page.waitForFunction(() => window.lamiera.game.world.body.get(46, 58).rot === 0, null, { timeout: 3000 }).catch(() => undefined);
  check('un clic fulmineo su Ruota vale lo stesso e il menu resta aperto', await benchRot() === 0 && await read(page, () => window.lamiera.game.build.chosen !== null), `(${await benchRot()})`);
  await click(page, '×');
  await moveThings(page);
  // The view has followed the character: the wall must be found again on the screen.
  await clickAt(page, 44.5, 53.5);
  await wait(page, 100);
  await page.screenshot({ path: 'shots/play-dismantle.png' });
  await click(page, 't:Smonta');
  check('clic sul muro, clic su Smonta: il muro non c\'è più', await read(page, () => window.lamiera.game.world.body.get(44, 53) === null));
  const next = await screenOf(page, 45.5, 53.5);
  await page.mouse.move(next.x, next.y);
  await wait(page, 100);
  await page.keyboard.press('Delete', { delay: 40 });
  await wait(page, 100);
  check('scorciatoia: Canc smonta ciò che si indica', await read(page, () => window.lamiera.game.world.body.get(45, 53) === null));
  await placeDoors(page);
  await click(page, 'Chiudi');
  check('il pulsante Chiudi esce dalla costruzione', await read(page, () => !window.lamiera.game.build.active));
  await read(page, () => { const { world } = window.lamiera.game; world.combat.hurtPlayer(world, 999); });
  await wait(page, 1800);
  await page.screenshot({ path: 'shots/play-death.png' });
  await click(page, 'Riprova');
  check('dopo la morte si riparte dall\'alba', await read(page, () => { const { game } = window.lamiera; return game.world.player.alive && game.world.player.vitals.health > 50 && game.screen === null; }));
  check('nessun errore di pagina (costruzione)', page.problems.length === 0);
  await page.context().close();
}

async function clickAt(page, x, y) {
  const p = await screenOf(page, x, y);
  await page.mouse.move(p.x, p.y);
  await wait(page, 100);
  await page.mouse.down();
  await wait(page, 50);
  await page.mouse.up();
  await wait(page, 120);
}

/** Moves a full crate (given) with the mouse alone, walking it over and rotating it; then cancels a second move. */
/** Two walls one against the other, from north to south, with a gap for a door in each: the doors must stand as in the preview, along the walls. */
async function placeDoors(page) {
  await read(page, () => { const { world } = window.lamiera.game; [55, 56, 58, 59].forEach((y) => [48, 49].forEach((x) => { const there = world.body.get(x, y); if (there) world.removeStructure(there, false); world.addStructure('woodwall', x, y, 0); })); [48, 49].forEach((x) => { const there = world.body.get(x, 57); if (there) world.removeStructure(there, false); }); world.player.bag.add('nails', 40); Object.assign(world.player, { x: 46.5, y: 57.5 }); });
  await wait(page, 700);
  // Its card is further along the shelf.
  await read(page, () => window.lamiera.game.build.choose('wooddoor'));
  const previews = [];
  for (const x of [48.5, 49.5]) {
    const at = await screenOf(page, x, 57.5);
    await page.mouse.move(at.x, at.y);
    await wait(page, 100);
    previews.push(await read(page, () => window.lamiera.game.build.spots[0].rot));
    if (x === 49.5) await page.screenshot({ path: 'shots/play-doors-preview.png' });
    await clickAt(page, x, 57.5);
    await wait(page, 100);
  }
  const turns = await read(page, async () => { const { panelTurn } = await import('/src/domain/systems/orientation.ts'); const { world } = window.lamiera.game; return [48, 49].map((x) => { const door = world.body.get(x, 57); return door ? panelTurn(world, door) : null; }); });
  await read(page, () => window.lamiera.game.build.cancel());
  await page.mouse.move(700, 120);
  await wait(page, 400);
  await page.screenshot({ path: 'shots/play-doors.png' });
  check('due porte parallele stanno nei loro muri, come nell\'anteprima', turns.join() === '1,1' && previews.join() === '1,1', JSON.stringify({ previews, turns }));
}

async function moveThings(page) {
  await read(page, () => { const { world } = window.lamiera.game; world.addStructure('crate', 49, 58, 0).behaviors[0].inventory.add('gear', 5); });
  const crate = () => read(page, () => { const { world } = window.lamiera.game; const s = [...world.structures.values()].filter((o) => o.defId === 'crate' && !o.wild).at(-1); return { x: s.rect.x, y: s.rect.y, rot: s.rot, gears: s.behaviors[0].inventory.count('gear') }; });
  const carrying = () => read(page, () => window.lamiera.game.build.carried !== null);
  await clickAt(page, 49.5, 58.5);
  await click(page, 't:Sposta');
  check('clic sulla cassa, clic su Sposta: è in mano', await carrying());
  const from = await read(page, () => window.lamiera.game.world.player.y);
  await page.keyboard.down('KeyW');
  await wait(page, 500);
  await page.keyboard.up('KeyW');
  await wait(page, 500);
  check('si cammina con l\'oggetto in mano', await read(page, (y) => window.lamiera.game.world.player.y < y - 0.3, from) && await carrying());
  await click(page, 't:Ruota');
  const goal = await screenOf(page, 49.5, 55.5);
  await page.mouse.move(goal.x, goal.y);
  await wait(page, 120);
  await page.screenshot({ path: 'shots/play-carry.png' });
  await clickAt(page, 49.5, 55.5);
  const moved = await crate();
  check('la cassa è al posto nuovo, girata e ancora piena', moved.x === 49 && moved.y === 55 && moved.rot === 1 && moved.gears === 5 && !(await carrying()), JSON.stringify(moved));
  await clickAt(page, 49.5, 55.5);
  await click(page, 't:Sposta');
  const lifted = await carrying();
  await click(page, 't:Annulla');
  const after = await crate();
  check('Annulla la lascia dov\'era', lifted && !(await carrying()) && after.x === 49 && after.y === 55);
}

/** A campfire (given) has two actions: they are clicked without the keyboard, clicking the object does the first, with the dead close by it strikes. */
async function touching(browser) {
  const page = await openGame(browser, 'mouse');
  await watchUi(page);
  await stage(page, { hour: 10, at: [47.5, 57.5], gear: true });
  await read(page, () => {
    const { world } = window.lamiera.game;
    [...world.nodes.values()].filter((n) => Math.hypot(n.x - 47, n.y - 56) < 10).forEach((n) => world.removeNode(n));
    [...world.structures.values()].filter((s) => Math.hypot(s.x - 47, s.y - 56) < 10).forEach((s) => world.removeStructure(s, false));
    world.zombies.length = 0;
    // The crate is behind the campfire: on its way up to the entries, the mouse passes over it.
    world.addStructure('campfire', 47, 56, 0);
    world.addStructure('crate', 47, 55, 0);
  });
  await wait(page, 900);
  const fire = await screenOf(page, 47.5, 56.5);
  await page.mouse.move(fire.x, fire.y);
  await page.waitForFunction(() => window.lamiera.game.world.interaction.current?.target.defId === 'campfire', null, { timeout: 4000 });
  await wait(page, 150);
  const labels = await read(page, async () => { const { it } = await import('/src/i18n/it.ts'); return window.lamiera.game.world.interaction.current.prompts.map((p) => it.prompt[p.id]); });
  await page.screenshot({ path: 'shots/play-touch.png' });
  const wood = await count(page, 'wood');
  const row = await read(page, (key) => window.spots.get(key), `t:${labels.find((l) => l === 'Aggiungi legna')}`);
  await page.mouse.move(row.x + 20, row.y, { steps: 12 });
  await wait(page, 120);
  check('salendo verso le voci resta il falò, non la cassa dietro', await read(page, () => window.lamiera.game.world.interaction.current?.target.defId === 'campfire'), JSON.stringify(labels));
  await page.mouse.click(row.x + 20, row.y, { delay: 50 });
  await wait(page, 150);
  check('un clic sulla voce aggiunge legna, senza colpire', await count(page, 'wood') < wood && await read(page, () => window.lamiera.game.world.player.swing >= 1), `(${wood} → ${await count(page, 'wood')})`);
  await page.mouse.click(fire.x, fire.y, { delay: 50 });
  await wait(page, 150);
  check('un clic sul falò apre la cucina', await read(page, () => window.lamiera.game.screen !== null));
  await page.screenshot({ path: 'shots/play-touchcook.png' });
  await page.keyboard.press('KeyQ');
  await read(page, () => { const { world } = window.lamiera.game; world.player.equipped = 0; window.swings = 0; world.events.on('swing', () => { window.swings += 1; }); });
  const strike = async (dx) => {
    await read(page, async (d) => { const { Zombie } = await import('/src/domain/model/Zombie.ts'); const { world } = window.lamiera.game; world.zombies.length = 0; world.zombies.push(new Zombie(world.nextId(), 'walker', world.player.x + d, world.player.y, false, 0.5)); window.swings = 0; }, dx);
    await wait(page, 150);
    // Pressed and released at once: on a slow PC it all falls within one frame.
    await page.mouse.click(fire.x, fire.y);
    await wait(page, 150);
    return read(page, () => ({ swings: window.swings, screen: window.lamiera.game.screen !== null }));
  };
  const close = await strike(3.5);
  check('con uno zombie addosso il clic colpisce e non apre niente', close.swings > 0 && !close.screen, JSON.stringify(close));
  const away = await strike(9);
  check('con uno zombie lontano il clic usa ancora l\'oggetto', away.swings === 0 && away.screen, JSON.stringify(away));
  // A bush right behind a tree, both within reach.
  await page.keyboard.press('KeyQ');
  const plants = await read(page, () => {
    const { world } = window.lamiera.game;
    world.zombies.length = 0;
    [...world.structures.values()].filter((s) => !s.wild).forEach((s) => world.removeStructure(s, false));
    world.addNode('shrub', 47, 55, 0);
    Object.assign(world.player, { x: 48.6, y: 56.3 });
    return { tree: world.addNode('tree', 47, 56, 0).id, shrub: world.nodeGrid.get(47, 55).id };
  });
  await wait(page, 900);
  const trunk = await screenOf(page, 47.5, 56.5, 0.8);
  await page.mouse.move(trunk.x, trunk.y);
  await wait(page, 100);
  await page.mouse.down();
  await wait(page, 1500);
  await page.mouse.up();
  await page.screenshot({ path: 'shots/play-chop.png' });
  const chopped = await read(page, ({ tree, shrub }) => { const { nodes } = window.lamiera.game.world; const t = nodes.get(tree); return { hit: !t || t.hp < t.def.hp, shrub: nodes.has(shrub) }; }, plants);
  check('un clic sull\'albero lo abbatte e lascia il cespuglio dietro', chopped.hit && chopped.shrub, JSON.stringify(chopped));
  check('nessun errore di pagina (mouse)', page.problems.length === 0);
  await page.context().close();
}

/** As in Dota: with the right button you walk, pick up, use and attack, without touching the keyboard. */
async function ordering(browser) {
  const page = await openGame(browser, 'ordini');
  await watchUi(page);
  await stage(page, { hour: 10, at: [47.5, 57.5], gear: true });
  await read(page, () => {
    const { world } = window.lamiera.game;
    [...world.nodes.values()].filter((n) => Math.hypot(n.x - 47, n.y - 56) < 14).forEach((n) => world.removeNode(n));
    [...world.structures.values()].filter((s) => Math.hypot(s.x - 47, s.y - 56) < 14).forEach((s) => world.removeStructure(s, false));
    world.zombies.length = 0;
    world.player.bag.entries().forEach(([id, qty]) => world.player.bag.take(id, qty));
    world.player.equipped = 0;
    for (let y = 53; y < 60; y++) world.addStructure('woodwall', 50, y, 0);
  });
  await settled(page);
  const me = () => read(page, () => { const { x, y } = window.lamiera.game.world.player; return { x, y }; });
  const right = async (x, y, h = 0) => { const p = await screenOf(page, x, y, h); await page.mouse.move(p.x, p.y); await wait(page, 60); await page.mouse.click(p.x, p.y, { button: 'right', delay: 30 }); await wait(page, 60); };
  const idle = (limit = 9000) => page.waitForFunction(() => !window.lamiera.game.world.orders.current, null, { timeout: limit }).catch(() => undefined);
  const near = async (x, y, by = 0.3) => { const p = await me(); return Math.hypot(p.x - x, p.y - y) < by; };
  await right(53.5, 56.5);
  await wait(page, 400);
  await page.screenshot({ path: 'shots/play-order.png' });
  await idle();
  check('un clic destro a terra ci va, girando attorno al muro', await near(53.5, 56.5), JSON.stringify(await me()));
  await settled(page);
  const branches = await read(page, () => window.lamiera.game.world.addNode('branches', 57, 54).id);
  await right(57.5, 54.5);
  await idle();
  check('un clic destro sui rami lontani li raccoglie', await read(page, (id) => !window.lamiera.game.world.nodes.has(id), branches) && await count(page, 'wood') > 0, await trail(page));
  await settled(page);
  const from = await me();
  const lead = await screenOf(page, from.x, from.y + 2.5);
  await page.mouse.move(lead.x, lead.y);
  await page.mouse.down({ button: 'right' });
  await wait(page, 1800);
  const led = await me();
  await page.mouse.up({ button: 'right' });
  check('tenendo premuto segue il cursore, oltre il primo punto', led.y > from.y + 3.5, `(${(led.y - from.y).toFixed(1)} caselle)`);
  await idle();
  await settled(page);
  const at = await me();
  const speedOf = async (clicks) => {
    await read(page, ({ x, y }) => Object.assign(window.lamiera.game.world.player, { x, y }), at);
    await wait(page, 700);
    const p = await screenOf(page, at.x, at.y + 5);
    await page.mouse.move(p.x, p.y);
    await wait(page, 60);
    for (let i = 0; i < clicks; i++) { await page.mouse.click(p.x, p.y, { button: 'right', delay: 30 }); await wait(page, 60); }
    return read(page, () => new Promise((done) => { setTimeout(() => { const { vx, vy } = window.lamiera.game.world.player; done(Math.hypot(vx, vy)); }, 350); }));
  };
  const [slow, fast] = [await speedOf(1), await speedOf(2)];
  check('due clic: di corsa', fast > slow * 1.4, `(${slow.toFixed(1)} → ${fast.toFixed(1)}) ${await trail(page)}`);
  await idle();
  const spot = await me();
  // A nearby tree would cover the crate and the click would go to it.
  await read(page, ({ x, y }) => { const { world } = window.lamiera.game; [...world.nodes.values()].filter((n) => Math.hypot(n.x - x + 3, n.y - y) < 6).forEach((n) => world.removeNode(n)); world.addStructure('crate', Math.floor(x) - 4, Math.floor(y), 0); }, spot);
  await settled(page);
  await right(Math.floor(spot.x) - 3.5, Math.floor(spot.y) + 0.5, 0.4);
  await page.waitForFunction(() => window.lamiera.game.screen !== null, null, { timeout: 6000 }).catch(() => undefined);
  check('un clic destro su una cassa ci va e la apre', await read(page, () => window.lamiera.game.screen?.constructor.name === 'StorageScreen'), `${JSON.stringify(spot)} ${await trail(page)}`);
  await page.screenshot({ path: 'shots/play-ordercrate.png' });
  await page.keyboard.press('KeyQ');
  await page.keyboard.press('KeyC', { delay: 40 });
  await wait(page, 200);
  const still = await me();
  await page.mouse.click(30, 450, { button: 'right', delay: 40 });
  await wait(page, 400);
  check('il destro chiude una schermata senza far partire il personaggio', await read(page, () => window.lamiera.game.screen === null) && await near(still.x, still.y, 0.05));
  const tree = await read(page, ({ x, y }) => window.lamiera.game.world.addNode('tree', Math.floor(x) + 4, Math.floor(y)).id, still);
  await wait(page, 200);
  const trunk = await screenOf(page, Math.floor(still.x) + 4.5, Math.floor(still.y) + 0.5, 0.6);
  await page.mouse.click(trunk.x, trunk.y, { delay: 40 });
  await page.waitForFunction((id) => !window.lamiera.game.world.nodes.has(id), tree, { timeout: 25000 }).catch(() => undefined);
  check('un solo clic (anche sinistro) su un albero lontano lo abbatte tutto', await read(page, (id) => !window.lamiera.game.world.nodes.has(id), tree));
  await idle();
  await settled(page);
  const foe = await read(page, async () => { const { Zombie } = await import('/src/domain/model/Zombie.ts'); const { world } = window.lamiera.game; const z = new Zombie(world.nextId(), 'walker', world.player.x + 6, world.player.y, false, 0.5); world.zombies.push(z); return { x: z.x, y: z.y, kills: world.player.kills }; });
  await right(foe.x, foe.y, 0.9);
  const order = await read(page, () => window.lamiera.game.world.orders.current?.kind);
  await wait(page, 300);
  await page.screenshot({ path: 'shots/play-attack.png' });
  await page.waitForFunction((n) => window.lamiera.game.world.player.kills > n, foe.kills, { timeout: 15000 }).catch(() => undefined);
  check('un clic destro su uno zombie lo insegue e lo abbatte', order === 'attack' && await read(page, (n) => window.lamiera.game.world.player.kills > n, foe.kills), `(${order})`);
  await idle();
  await settled(page);
  await click(page, 't:B');
  await click(page, 's:woodwall');
  await wait(page, 900);
  const base = await me();
  await right(base.x - 2, base.y - 1);
  await idle();
  check('costruendo, il destro fa camminare e il pezzo resta in mano', await near(base.x - 2, base.y - 1) && await read(page, () => window.lamiera.game.build.selected === 'woodwall'));
  await click(page, 't:Annulla');
  await click(page, 'Chiudi');
  await settled(page);
  const ruin = await read(page, () => { const { world } = window.lamiera.game; const [x, y] = [Math.floor(world.player.x) - 4, Math.floor(world.player.y)]; [[x, y], [x - 1, y]].forEach(([a, b]) => { const n = world.nodeGrid.get(a, b); if (n) world.removeNode(n); }); world.addStructure('brickwall', x, y, 0, true); return { x, y, rubble: world.player.bag.count('rubble') }; });
  await wait(page, 200);
  await right(ruin.x + 0.5, ruin.y + 0.5, 0.8);
  await page.waitForFunction((n) => window.lamiera.game.world.player.bag.count('rubble') > n, ruin.rubble, { timeout: 12000 }).catch(() => undefined);
  await page.screenshot({ path: 'shots/play-ruin.png' });
  check('un clic destro su un muro in rovina lo smonta e dà macerie', await count(page, 'rubble') === ruin.rubble + 4, await trail(page));
  check('nessun errore di pagina (ordini)', page.problems.length === 0, page.problems.join(' | '));
  await page.context().close();
}

async function leisure(browser) {
  const page = await openGame(browser, 'svago');
  await stage(page, { hour: 10, base: true, at: [49.5, 54.6] });
  await page.waitForFunction(() => window.lamiera.game.world.interaction.current?.prompts[0].enabled, null, { timeout: 8000 });
  const before = await read(page, () => window.lamiera.game.world.player.vitals.morale);
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.lamiera.game.screen?.game?.score > 0, null, { timeout: 8000 }).catch(() => undefined);
  const score = await read(page, () => window.lamiera.game.screen?.game?.score ?? -1);
  await page.screenshot({ path: 'shots/play-snake.png' });
  check('il computer apre un gioco funzionante', score >= 1, `(punti ${score})`);
  await page.keyboard.press('KeyQ');
  await wait(page, 200);
  const after = await read(page, () => window.lamiera.game.world.player.vitals.morale);
  check('giocare alza il morale', after > before + 3, `(${before.toFixed(0)} → ${after.toFixed(0)})`);
  await read(page, () => { const { player } = window.lamiera.game.world; [player.x, player.y] = [51.5, 54.6]; });
  await page.waitForFunction(() => window.lamiera.game.world.interaction.current?.prompts[0].id === 'do.arcade', null, { timeout: 4000 });
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.lamiera.game.screen?.game?.score > 0, null, { timeout: 8000 }).catch(() => undefined);
  await page.screenshot({ path: 'shots/play-breaker.png' });
  check('il cabinato apre un gioco funzionante', await read(page, () => window.lamiera.game.screen?.game?.score > 0));
  check('nessun errore di pagina (svago)', page.problems.length === 0);
  await page.context().close();
}

/** A laptop: small window, and a touchpad instead of the wheel. */
async function touchpad(browser) {
  const page = await openGame(browser, 'portatile', { width: 800, height: 450 });
  await stage(page, { hour: 10, at: [46.5, 56.5], gear: true });
  await read(page, () => { const { world } = window.lamiera.game; world.zombies.length = 0; world.step = () => undefined; });
  const rig = () => read(page, () => { const { rig: r } = window.lamiera.view; return { zoom: r.zoomGoal, yaw: r.yawGoal }; });
  const settled = async () => { await wait(page, 100); await page.waitForFunction(() => { const { rig: r } = window.lamiera.view; return Math.abs(r.yawGoal - r.yaw) < 0.002; }, null, { timeout: 5000 }); };
  /** Many small steps, as fingers do. */
  const swipe = async (dx, dy, steps = 20) => { for (let i = 0; i < steps; i++) await page.mouse.wheel(dx, dy); await wait(page, 120); };
  await page.mouse.move(400, 250);
  const start = await rig();
  await swipe(0, 10);
  const away = await rig();
  check('due dita: la visuale si allontana senza salti', away.zoom > start.zoom * 1.08 && away.zoom < start.zoom * 1.25, `(${start.zoom.toFixed(1)} → ${away.zoom.toFixed(1)})`);
  await swipe(0, -10);
  check('due dita indietro: torna dov\'era', Math.abs((await rig()).zoom - start.zoom) < 0.05);
  await page.keyboard.down('Control');
  await swipe(0, -2);
  await page.keyboard.up('Control');
  const near = await rig();
  check('pizzico: la mappa cresce quanto le dita si aprono', Math.abs(start.zoom / near.zoom - Math.exp(0.4)) < 0.05, `(×${(start.zoom / near.zoom).toFixed(2)})`);
  check('il pizzico non ingrandisce la pagina', await read(page, () => window.visualViewport.scale === 1 && window.innerWidth === 800));
  await swipe(10, 1);
  check('di lato non cambia lo zoom', Math.abs((await rig()).zoom - near.zoom) < 0.01);

  const beside = (side) => read(page, (s) => { const { ui } = window.lamiera.game; return [(ui.w / 2 + s * 216) * ui.scale, 56 * ui.scale]; }, side);
  /** Where a thing to the right of the player is seen: below if the map turned clockwise. */
  const eastBelow = () => read(page, () => { const { game } = window.lamiera; const { player } = game.world; return game.locate(player.x + 3, 0, player.y).y > game.locate(player.x, 0, player.y).y + 20; });
  await page.mouse.click(...await beside(1));
  await settled();
  check('la freccia destra gira la mappa di 45 gradi in senso orario', Math.abs((await rig()).yaw - Math.PI / 4) < 0.02 && await eastBelow());
  check('il clic sulla freccia non manda a spasso il personaggio', await read(page, () => window.lamiera.game.world.orders.current === null));
  await page.mouse.click(...await beside(-1));
  await settled();
  check('la freccia sinistra torna indietro', Math.abs((await rig()).yaw) < 0.02);
  await page.mouse.down();
  await wait(page, 1200);
  await page.mouse.up();
  const spun = await rig();
  check('tenuta premuta gira in continuo', spun.yaw < -1.6, `(${spun.yaw.toFixed(2)})`);
  await wait(page, 200);
  check('lasciata, si ferma', Math.abs((await rig()).yaw - spun.yaw) < 0.1);
  await page.mouse.move(400, 250);
  await page.screenshot({ path: 'shots/play-laptop.png' });

  await page.keyboard.press('KeyB');
  await wait(page, 300);
  const { yaw } = await rig();
  await page.mouse.click(...await beside(1));
  await wait(page, 100);
  check('le frecce funzionano anche costruendo', (await rig()).yaw > yaw + 0.3);
  const scroll = () => read(page, () => window.lamiera.game.buildPanel.shelf.offset);
  await page.mouse.move(150, 390);
  await swipe(15, 1);
  const along = await scroll();
  check('l\'elenco scorre di lato con due dita', along > 100, `(${along.toFixed(0)})`);
  await swipe(0, -15);
  check('e anche su e giù', await scroll() < along - 100);
  // Whoever knows neither gesture nor wheel: arrows at the ends and a bar to drag.
  const shelfSpot = (name) => read(page, (id) => { const { ui } = window.lamiera.game; const b = ui.marks.get(id); return b && [(b.x + b.w / 2) * ui.scale, (b.y + b.h / 2) * ui.scale]; }, `shelf:${name}`);
  while (await shelfSpot('previous')) { await page.mouse.click(...await shelfSpot('previous')); await wait(page, 500); }
  check('all’inizio la freccia indietro è spenta', await scroll() < 1);
  await page.mouse.click(...await shelfSpot('next'));
  await wait(page, 600);
  const turned = await scroll();
  check('la freccia in fondo all’elenco lo fa scorrere', turned > 200, `(${turned.toFixed(0)})`);
  await page.screenshot({ path: 'shots/play-laptop-build.png' });
  while (await shelfSpot('next')) { await page.mouse.click(...await shelfSpot('next')); await wait(page, 500); }
  check('a forza di clic si arriva all’ultimo pezzo', await read(page, async () => { const { STRUCTURES } = await import('/src/config/structures.ts'); const { game } = window.lamiera; const last = Object.keys(STRUCTURES).filter((id) => STRUCTURES[id].cat === game.build.category && !STRUCTURES[id].hidden && !STRUCTURES[id].prize).at(-1); return game.ui.marks.has(`card:${last}`); }));
  const [barX, barY] = await shelfSpot('bar');
  const pieces = await read(page, () => { const { game } = window.lamiera; game.build.choose('woodwall'); game.world.player.bag.add('wood', 50); return game.world.structures.size; });
  await page.mouse.move(barX, barY);
  await page.mouse.down();
  await page.mouse.move(barX - 60, barY, { steps: 4 });
  await wait(page, 100);
  const dragged = await scroll();
  await page.screenshot({ path: 'shots/play-laptop-bar.png' });
  await page.mouse.move(barX - 400, 200, { steps: 4 });
  await wait(page, 100);
  await page.mouse.up();
  await wait(page, 100);
  check('la barra si trascina, anche uscendo dal pannello, e non costruisce niente', dragged > 0 && await scroll() < 1 && await read(page, () => window.lamiera.game.world.structures.size) === pieces, `(${dragged.toFixed(0)})`);
  await page.keyboard.press('KeyB');

  await read(page, () => { const { game } = window.lamiera; window.eaten = 0; game.consume = () => { window.eaten++; }; });
  await page.keyboard.press('KeyC');
  await wait(page, 200);
  const before = await rig();
  const [x, y] = await read(page, () => { const { ui } = window.lamiera.game; return [ui.w * ui.scale, ui.h * ui.scale]; });
  for (let at = 0.54; at < 0.7; at += 0.02) { await page.mouse.click(x * at, y - 40); await wait(page, 60); }
  await wait(page, 100);
  check('un clic in una finestra non preme ciò che copre', await read(page, () => window.eaten === 0) && Math.abs((await rig()).yaw - before.yaw) < 0.01);
  check('nessun errore di pagina (portatile)', page.problems.length === 0);
  await page.context().close();
}

/** The guide for new players: whoever clicks only where it points, with the button it shows, must get to the end. */
async function guided(browser) {
  const page = await openGame(browser, 'tutorial', { width: 800, height: 450 });
  const enter = (seed) => page.evaluate(async (s) => {
    const { WorldGenerator } = await import('/src/domain/WorldGenerator.ts');
    const { game } = window.lamiera;
    game.freshWorld = () => new WorldGenerator(s).generate();
    // Otherwise it would resume the game played so far.
    game.eraseSlot(0);
    game.playSlot(0);
    if (window.hint !== undefined) return;
    const { tutorial } = game;
    const real = tutorial.hint.bind(tutorial);
    window.hint = null;
    tutorial.hint = (...args) => { window.hint = real(...args); return window.hint; };
  }, seed);
  const look = () => read(page, () => {
    const { game } = window.lamiera;
    const { hint } = window;
    const at = hint && ('box' in hint ? { x: hint.box.x + hint.box.w / 2, y: hint.box.y + hint.box.h / 2 } : game.locate(hint.point.x, 0, hint.point.y));
    return { goal: game.world.objectives.current.id, lesson: game.lesson, kills: game.world.player.kills, busy: game.screen !== null || game.build.active, button: hint?.button, twice: hint?.twice, at: at && [at.x * game.ui.scale, at.y * game.ui.scale] };
  });
  /** Obeys the guide until `done`, for a minute at most. */
  const obey = async (done) => {
    let clicks = 0;
    for (const end = Date.now() + 60000; Date.now() < end;) {
      const now = await look();
      if (done(now)) return clicks;
      if (now.at) {
        await page.mouse.move(...now.at);
        await wait(page, 40);
        for (let i = now.twice ? 2 : 1; i > 0; i--) { await page.mouse.click(...now.at, { button: now.button }); await wait(page, 60); }
        clicks++;
      }
      await wait(page, 200);
    }
    return null;
  };
  // In this world a heap of scrap lies hidden behind a wall.
  await enter(11);
  await wait(page, 300);
  await page.screenshot({ path: 'shots/play-tutorial.png' });
  check('la guida parte con la partita', (await look()).lesson?.step === 0 && (await look()).button === 'right');
  await read(page, () => { const { game } = window.lamiera; const zombie = game.world.zombies[0]; const { player } = game.world; game.world.zombies = [zombie]; Object.assign(zombie, { x: player.x + 3.5, y: player.y + 1, mode: 'chase' }); game.world.ai.indexBuckets(game.world.zombies); });
  check('mostra come abbattere il primo zombie', await obey(({ kills }) => kills > 0) !== null, `(salute ${await read(page, () => Math.round(window.lamiera.game.world.player.vitals.health))})`);
  const clicks = await obey(({ lesson, busy }) => lesson === null && !busy);
  check('chi clicca solo dove indica arriva in fondo', clicks !== null && (await look()).goal === 'bed', `(${clicks} clic, ${(await look()).goal})`);
  await enter(12);
  await wait(page, 300);
  const fresh = await look();
  check('finita, non torna in una partita nuova', fresh.lesson === null && !fresh.at && fresh.goal === 'wood' && fresh.kills === 0, JSON.stringify(fresh));
  await read(page, () => { window.lamiera.game.tutorial.settings.tutorialDone = false; });
  await enter(12);
  // Whoever has not fought yet meets the first zombie right after the campfire, and the guide stays until it falls.
  const visited = await obey(({ lesson }) => lesson?.teach === 'strike');
  await wait(page, 400);
  await page.screenshot({ path: 'shots/play-tutorial-visitor.png' });
  await obey(({ busy, at }) => !busy && at);
  await page.screenshot({ path: 'shots/play-tutorial-strike.png' });
  const beaten = await obey(({ lesson, busy }) => lesson === null && !busy);
  const veteran = await look();
  check('dopo il falò arriva il primo zombie, e la guida insegna a colpirlo', visited !== null && beaten !== null && veteran.kills === 1 && veteran.goal === 'bed', JSON.stringify(veteran));
  // In the new game: in the one just finished the guide would end again at once.
  await enter(12);
  await read(page, () => { window.lamiera.game.tutorial.settings.tutorialDone = false; });
  await watchUi(page);
  await wait(page, 300);
  await click(page, 'Salta il tutorial');
  await wait(page, 200);
  const skipped = await look();
  check('si può saltare', skipped.lesson === null && !skipped.at && !skipped.busy && skipped.goal === 'wood', JSON.stringify(skipped));
  await page.reload();
  await sculpted(page);
  check('ricaricando resta saltata', await read(page, () => window.lamiera.game.tutorial.settings.tutorialDone));
  check('nessun errore di pagina (tutorial)', page.problems.length === 0);
  await page.context().close();
}

/** Controls: gaze, camera, aim, menu. */
async function handling(browser) {
  const page = await openGame(browser, 'comandi');
  await stage(page, { hour: 10, at: [46.5, 56.5], gear: true });
  await read(page, () => { const { world } = window.lamiera.game; [...world.nodes.values()].filter((n) => Math.hypot(n.x - 46, n.y - 56) < 12).forEach((n) => world.removeNode(n)); world.zombies.length = 0; world.player.bag.entries().forEach(([id, qty]) => world.player.bag.take(id, qty)); });
  // A click on a ruined wall would dismantle it: only bare ground is left around.
  await read(page, () => { const { world } = window.lamiera.game; [...world.structures.values()].filter((s) => Math.hypot(s.x - 46, s.y - 56) < 14).forEach((s) => world.removeStructure(s, false)); });
  check('zaino leggero nella prova', await read(page, () => !window.lamiera.game.world.player.overweight));
  const state = () => read(page, () => { const { game, view } = window.lamiera; const { player } = game.world; return { x: player.x, y: player.y, look: Math.cos(player.facing), camX: view.rig.focus.x - player.x, swing: player.swing, paused: game.screen !== null }; });
  await page.mouse.move(200, 450);
  await wait(page, 700);
  const still = await state();
  check('muovere il mouse non sposta la visuale', Math.abs(still.camX) < 0.05, `(${still.camX.toFixed(2)})`);
  await page.keyboard.down('KeyD');
  await wait(page, 500);
  const walking = await state();
  await page.screenshot({ path: 'shots/play-walk.png' });
  check('cammina guardando avanti col cursore dietro', walking.x > still.x + 1 && walking.look > 0.95, `(${walking.look.toFixed(2)})`);
  await page.mouse.down();
  await wait(page, 500);
  const aiming = await state();
  await page.screenshot({ path: 'shots/play-aim.png' });
  check('colpendo si volta verso il cursore mentre cammina', aiming.x > walking.x + 0.8 && aiming.look < -0.9, `(${aiming.look.toFixed(2)})`);
  await page.mouse.up();
  await wait(page, 900);
  check('smesso di colpire torna a guardare avanti', (await state()).look > 0.95);
  await page.keyboard.up('KeyD');
  const yaw = () => read(page, () => window.lamiera.view.rig.yaw);
  // On a loaded computer the view keeps gliding for a while: read halfway, it would give a wrong direction.
  const steady = () => page.waitForFunction(() => { const { rig } = window.lamiera.view; return Math.abs(rig.yawGoal - rig.yaw) < 0.002; }, null, { timeout: 5000 });
  await page.keyboard.press('KeyX', { delay: 40 });
  await wait(page, 1000);
  const tapped = await yaw();
  check('un tocco di X gira la mappa di 45 gradi', Math.abs(tapped - Math.PI / 4) < 0.02, `(${tapped.toFixed(2)})`);
  await page.keyboard.down('KeyZ');
  await wait(page, 1300);
  await page.keyboard.up('KeyZ');
  const spun = await yaw();
  check('Z tenuto gira in continuo', spun < tapped - 1.6, `(${spun.toFixed(2)})`);
  await steady();
  const rest = await yaw();
  await page.mouse.move(800, 450);
  await page.mouse.down({ button: 'middle' });
  await page.mouse.move(600, 450, { steps: 8 });
  await wait(page, 80);
  await page.mouse.up({ button: 'middle' });
  await page.mouse.move(900, 450);
  await wait(page, 200);
  const dragged = await yaw();
  await page.screenshot({ path: 'shots/play-spin.png' });
  check('la rotella premuta trascina la mappa', Math.abs(dragged - rest - 1.2) < 0.05, `(${(dragged - rest).toFixed(2)})`);
  await steady();
  const start = await state();
  await page.keyboard.down('KeyW');
  await wait(page, 500);
  await page.keyboard.up('KeyW');
  const [a, b, turn] = [start, await state(), await yaw()];
  const [mx, my] = [b.x - a.x, b.y - a.y];
  check('a mappa girata W va verso l\'alto dello schermo', (-mx * Math.sin(turn) - my * Math.cos(turn)) / Math.hypot(mx, my) > 0.98, `(${mx.toFixed(2)}, ${my.toFixed(2)}, visuale ${turn.toFixed(2)}) ${await trail(page)}`);
  await page.keyboard.press('KeyP');
  await wait(page, 200);
  check('P apre la pausa', (await state()).paused);
  await page.keyboard.press('KeyP');
  await wait(page, 200);
  check('P la chiude', !(await state()).paused);
  check('nessun errore di pagina (comandi)', page.problems.length === 0);
  await page.context().close();
}

/** Day before the horde: announcement, radio, arrow, then the new zombies in action. */
async function eve(browser) {
  const page = await openGame(browser, 'vigilia');
  await watchUi(page);
  const onScreen = (part) => read(page, (p) => [...window.spots].some(([key, spot]) => key.startsWith('t:') && key.includes(p) && performance.now() - spot.at < 200), part);
  const plan = { kind: 'pincer', sides: ['east', 'west'], size: 4, waves: [['walker', 'walker'], ['runner'], ['saboteur']] };
  await stage(page, { day: 6, hour: 9, base: true, at: [46.5, 63.6], plan });
  await read(page, () => { const { world } = window.lamiera.game; [...world.structures.values()].filter((s) => s.defId === 'radio').forEach((s) => { s.on = false; }); world.horde.plan.known = false; });
  await wait(page, 400);
  check('al mattino l\'orda è annunciata con lato e carattere', await onScreen('Attacco a tenaglia · EST E OVEST'));
  check('senza radio la composizione resta nascosta', await onScreen('Ascolta una radio') && !(await onScreen('1 sabotatore')));
  await read(page, () => { const { world } = window.lamiera.game; [...world.structures.values()].filter((s) => s.defId === 'radio').forEach((s) => { s.on = true; }); Object.assign(world.player, { x: 44.5, y: 57.8 }); });
  await wait(page, 700);
  check('con la radio accesa vicino si legge chi arriva', await onScreen('1 sabotatore'));
  await read(page, () => { const { world } = window.lamiera.game; world.clock.hours = 5 * 24 + 21.98; });
  await wait(page, 1500);
  const begun = await read(page, () => { const { world } = window.lamiera.game; return { active: world.horde.active, xs: world.zombies.filter((z) => z.horde).map((z) => Math.sign(z.x - world.player.x)) }; });
  check('arriva dai due lati annunciati', begun.active && begun.xs.includes(1) && begun.xs.includes(-1), JSON.stringify(begun.xs));
  check('durante l\'orda si vede quanti ne restano', await onScreen('ancora 4'));
  await page.screenshot({ path: 'shots/play-eve.png' });
  await stage(page, { day: 10, hour: 23, base: true, at: [44.5, 57.8], foes: [['saboteur', 15, -5], ['bloated', 13, 3]] });
  await read(page, () => {
    const { world } = window.lamiera.game;
    window.seen = { burst: false, sabotage: false };
    world.events.on('explosion', ({ gore }) => { if (gore) window.seen.burst = true; });
    world.events.on('structureHit', ({ structure }) => { if (structure.defId === 'generator' && world.zombies.some((z) => z.kind === 'saboteur' && z.prey === structure)) window.seen.sabotage = true; });
  });
  await page.waitForFunction(() => window.seen.sabotage, null, { timeout: 12000 }).catch(() => undefined);
  await page.screenshot({ path: 'shots/play-sabotage.png' });
  await page.waitForFunction(() => window.seen.burst, null, { timeout: 15000 }).catch(() => undefined);
  await wait(page, 90);
  await page.screenshot({ path: 'shots/play-burst.png' });
  const seen = await read(page, () => window.seen);
  check('il sabotatore attacca il generatore', seen.sabotage);
  check('il gonfio scoppia', seen.burst);
  check('nessun errore di pagina (vigilia)', page.problems.length === 0);
  await page.context().close();
}

/** The morning after: a real horde that ends, piles, report at dawn, repair with one key. */
async function morning(browser) {
  const page = await openGame(browser, 'mattino');
  await watchUi(page);
  await stage(page, { day: 6, hour: 21.97, base: true, at: [37.5, 63.5], plan: { kind: 'normal', sides: ['west'], size: 9, waves: [['walker', 'walker', 'brute'], ['walker', 'walker', 'walker'], ['walker', 'walker', 'walker']] } });
  const now = (fn, arg) => read(page, fn, arg);
  await now(() => {
    const { world } = window.lamiera.game;
    world.zombies.length = 0;
    [...world.nodes.values()].filter((n) => Math.hypot(n.x - 37, n.y - 63) < 12).forEach((n) => world.removeNode(n));
  });
  await page.waitForFunction(() => window.lamiera.game.world.horde.active, null, { timeout: 6000 }).catch(() => undefined);
  await now(async () => {
    const { Gear } = await import('/src/domain/model/Gear.ts');
    const { player } = window.lamiera.game.world;
    player.gears.push(new Gear('melee', ['hammer', 'stick', 'none']));
    ['wood', 'scrap', 'sheet', 'nails'].forEach((id) => player.bag.add(id, 30));
  });
  await now(() => {
    const { world } = window.lamiera.game;
    [...world.structures.values()].filter((s) => s.defId === 'woodwall').slice(0, 6).forEach((s) => world.damageStructure(s, 90));
    world.removeStructure([...world.structures.values()].find((s) => s.defId === 'railing' || s.defId === 'barbedwire'), true);
  });
  await page.keyboard.press('KeyT', { delay: 40 });
  await wait(page, 150);
  check('durante l\'orda non si ripara tutto', await now(() => { const { world } = window.lamiera.game; return world.horde.active && world.player.hasHammer && world.maintenance.damaged().length >= 6; }));
  // Killed by the test as soon as they appear, near the player: what matters here is what comes after.
  const ended = page.waitForFunction(() => {
    const { world } = window.lamiera.game;
    world.horde.timer = Math.min(world.horde.timer, 0.2);
    world.zombies.filter((z) => z.horde && z.alive).forEach((z, i) => { z.x = world.player.x - 1.6 - (i % 3); z.y = world.player.y - 1 + Math.floor(i / 3); world.combat.hurtZombie(z, { damage: 9999, angle: Math.PI, knockback: 0, burn: 0, shock: 0, by: i % 2 ? 'turret' : undefined }); });
    return !world.horde.active;
  }, null, { timeout: 20000 });
  await ended.catch((e) => console.log(String(e).slice(0, 400)));
  await wait(page, 300);
  const dropped = await now(() => [...window.lamiera.game.world.nodes.values()].filter((n) => n.defId === 'spoils' || n.defId === 'trove').length);
  check('finita l\'orda restano dei mucchi', dropped === 4, `(${dropped})`);
  check('di notte il resoconto aspetta', await now(() => window.lamiera.game.screen === null));
  await page.screenshot({ path: 'shots/play-spoils.png' });
  const pile = await now(() => { const { player, nodes } = window.lamiera.game.world; return [...nodes.values()].filter((n) => n.defId === 'spoils').map((n) => ({ x: n.x, y: n.y, d: Math.hypot(n.x - player.x, n.y - player.y) })).sort((a, b) => a.d - b.d)[0]; });
  const weight = await now(() => window.lamiera.game.world.player.bag.weight);
  await walk(page, pile, 0.9, 5000);
  const p = await screenOf(page, pile.x, pile.y);
  await page.mouse.move(p.x, p.y);
  await wait(page, 80);
  await page.mouse.click(p.x, p.y, { delay: 40 });
  await wait(page, 150);
  check('un mucchio si raccoglie con un clic', await now(() => window.lamiera.game.world.player.bag.weight) > weight);
  await now(() => { window.lamiera.game.world.clock.hours = 6 * 24 + 5.49; });
  await page.waitForFunction(() => window.lamiera.game.screen?.report, null, { timeout: 6000 }).catch(() => undefined);
  await wait(page, 700);
  await page.screenshot({ path: 'shots/play-morning.png' });
  const report = await now(() => window.lamiera.game.screen?.report ?? null);
  check('all\'alba si apre il resoconto', report !== null && report.slain.player + report.slain.turret === 9 && report.lost.barbedwire === 1, JSON.stringify(report));
  await page.mouse.move(20, 20);
  await click(page, 'Ripara tutto (T)');
  await wait(page, 150);
  check('un clic ripara tutto (martello e materiali regalati)', await now(() => window.lamiera.game.world.maintenance.damaged().length === 0));
  await click(page, 'Al lavoro');
  check('si torna al gioco', await now(() => window.lamiera.game.screen === null));
  await now(() => { const { world } = window.lamiera.game; [...world.structures.values()].find((s) => s.defId === 'woodwall' && !s.wild).hp = 50; });
  await page.keyboard.press('KeyT', { delay: 40 });
  await wait(page, 150);
  check('T ripara anche fuori dal resoconto', await now(() => window.lamiera.game.world.maintenance.damaged().length === 0));
  await now(() => { const { world } = window.lamiera.game; [...world.structures.values()].find((s) => s.defId === 'woodwall' && !s.wild).hp = 50; });
  await page.keyboard.press('KeyB');
  await wait(page, 200);
  await page.screenshot({ path: 'shots/play-mend.png' });
  await click(page, 'Ripara tutto (T)');
  check('il pulsante c\'è anche in costruzione', await now(() => window.lamiera.game.world.maintenance.damaged().length === 0));
  check('nessun errore di pagina (mattino)', page.problems.length === 0);
  await page.context().close();
}

/** On its own: frames are measured here. */
async function horde(browser) {
  const page = await openGame(browser, 'orda');
  await stage(page, { hour: 21.95, base: true, at: [37.4, 58.5], gear: true, torch: true });
  await read(page, () => { window.lamiera.game.world.player.bag.add('shell', 200); });
  const from = await read(page, () => window.lamiera.game.world.player.kills);
  await page.waitForFunction(() => window.lamiera.game.world.zombies.length > 20, null, { timeout: 9000 }).catch(() => undefined);
  await read(page, () => {
    window.frames = [];
    window.work = [];
    const { game } = window.lamiera;
    const { frame } = game;
    game.frame = (dt) => { const start = performance.now(); frame.call(game, dt); window.work.push(performance.now() - start); window.frames.push(dt * 1000); };
  });
  const end = Date.now() + 17000;
  let most = 0;
  while (Date.now() < end) {
    const foe = await read(page, () => { const { player, zombies } = window.lamiera.game.world; const z = [...zombies].sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0]; return z ? { x: z.x, y: z.y, d: Math.hypot(z.x - player.x, z.y - player.y), n: zombies.length } : null; });
    if (foe) { most = Math.max(most, foe.n); const p = await screenOf(page, foe.x, foe.y, 0.95); await page.mouse.move(p.x, p.y); if (foe.d < 11) await page.mouse.down(); else await page.mouse.up(); }
    await wait(page, 50);
  }
  await page.screenshot({ path: 'shots/play-horde.png' });
  await page.mouse.up();
  const result = await read(page, () => {
    const at = (list, q) => [...list].sort((a, b) => a - b)[Math.floor(list.length * q)].toFixed(1);
    const { world } = window.lamiera.game;
    return { kills: world.player.kills, health: Math.round(world.player.vitals.health), started: world.horde.active, frames: window.frames.length, median: at(window.frames, 0.5), p95: at(window.frames, 0.95), worst: at(window.frames, 0.999), cpu: at(window.work, 0.5), cpu95: at(window.work, 0.95) };
  });
  check('l\'orda parte da sola alle 22', result.started);
  check('zombie abbattuti', result.kills > from, JSON.stringify({ most, ...result }));
  check('mediana sotto 17,5 ms per fotogramma', Number(result.median) < 17.5, `(${result.median} ms)`);
  check('nessun errore di pagina (orda)', page.problems.length === 0);
  await page.context().close();
}

/** Crafts map and markers with the real buttons (materials given), then pins, changes and removes. */
async function mapping(browser) {
  const page = await openGame(browser, 'mappa');
  await stage(page, { hour: 9, base: true, at: [46.5, 62.5] });
  await watchUi(page);
  await read(page, () => { const { bag } = window.lamiera.game.world.player; bag.add('cloth', 10); bag.add('wood', 4); bag.add('scrap', 4); });
  const markers = () => read(page, () => window.lamiera.game.world.cartography.markers.map(({ x, y, kind }) => ({ x, y, kind })));
  const isOpen = () => read(page, () => window.lamiera.game.screen?.constructor.name === 'MapScreen');
  await page.keyboard.press('KeyM', { delay: 40 });
  await wait(page, 150);
  check('senza mappa M non apre nulla', !(await isOpen()));
  await page.keyboard.press('KeyC', { delay: 40 });
  await wait(page, 400);
  for (const id of ['i:map', 'i:marker']) { await click(page, id); await click(page, 'Fabbrica'); }
  await page.screenshot({ path: 'shots/play-mapcraft.png' });
  await page.waitForFunction(() => { const { cartography } = window.lamiera.game.world; return cartography.hasMap && cartography.spare === 3; }, null, { timeout: 12000 }).catch(() => undefined);
  check('mappa e tre segnaposto fabbricati', await count(page, 'map') === 1 && await count(page, 'marker') === 3);
  await page.keyboard.press('KeyQ', { delay: 40 });
  await wait(page, 300);
  await page.keyboard.press('KeyM', { delay: 40 });
  await wait(page, 200);
  check('M apre la mappa', await isOpen());
  // The sheet sits in a square box: 1110×830 with margins 36 and 88/32, as in MapScreen.
  const pixel = (x, y) => read(page, ([a, b]) => { const { ui } = window.lamiera.game; const side = 830 - 120; const left = (ui.w - 1110) / 2 + 36; const top = (ui.h - 830) / 2 + 88; return { x: (left + (a / 96) * side) * ui.scale, y: (top + (b / 96) * side) * ui.scale }; }, [x, y]);
  const tap = async (x, y, button = 'left') => { const p = await pixel(x, y); await page.mouse.move(p.x, p.y); await wait(page, 60); await page.mouse.click(p.x, p.y, { button, delay: 50 }); await wait(page, 120); };
  await tap(52, 70);
  const first = await markers();
  check('un clic pianta il segnaposto dove si indica', first.length === 1 && Math.hypot(first[0].x - 52, first[0].y - 70) < 0.5, JSON.stringify(first));
  await click(page, 't:Pericolo');
  await tap(20, 20);
  await click(page, 't:Bottino');
  await tap(52, 70);
  const changed = await markers();
  check('un altro clic ne cambia il simbolo', changed.length === 2 && changed.some((m) => m.kind === 'loot' && m.y > 60) && changed.some((m) => m.kind === 'danger'), JSON.stringify(changed));
  await page.screenshot({ path: 'shots/play-map.png' });
  await tap(20, 20, 'right');
  check('il clic destro lo riprende e la mappa resta aperta', (await markers()).length === 1 && await count(page, 'marker') === 2 && await isOpen());
  await tap(80, 12);
  await page.keyboard.press('KeyM', { delay: 40 });
  await page.keyboard.press('KeyX', { delay: 40 });
  await wait(page, 1200);
  check('M la richiude', !(await isOpen()));
  await page.screenshot({ path: 'shots/play-minimap.png' });
  await page.mouse.click(1600 - 120, 300, { delay: 50 });
  await wait(page, 150);
  check('un clic sulla minimappa apre la mappa', await isOpen());
  check('nessun errore di pagina (mappa)', page.problems.length === 0, page.problems.join(' | '));
  await page.context().close();
}

const browser = await launch();
const guard = (name, run) => run(browser).catch((e) => check(name, false, String(e.message).slice(0, 300)));
/** Tries every part of the inventions while switching between weapon types, then checks that an isolated error does not stop the game. */
async function inventing(browser) {
  const page = await openGame(browser, 'fabbrica');
  await watchUi(page);
  await stage(page, { screen: 'invent', gear: true });
  await read(page, () => window.lamiera.game.world.player.bag.add('wood', 20));
  /** Frames drawn from now on: six are enough, with plenty of time because the games run together. */
  const frames = () => read(page, () => new Promise((done) => {
    const { game } = window.lamiera;
    const { frame } = game;
    let n = 0;
    const finish = () => { delete game.frame; done(n); };
    const timer = setTimeout(finish, 4000);
    game.frame = (dt) => { n += 1; if (n === 6) { clearTimeout(timer); finish(); } frame.call(game, dt); };
  }));
  const parts = await read(page, async () => { const { PARTS } = await import('/src/config/gear.ts'); return Object.entries(PARTS).filter(([id]) => id !== 'none' && id !== 'bare').map(([id, { blueprint }]) => [id, blueprint]); });
  for (const [tab, blueprint] of [['A distanza', 'ranged'], ['Da mischia e attrezzi', 'melee'], ['A distanza', 'ranged']]) {
    await click(page, tab);
    const alive = await frames();
    check(`passa a «${tab}» e il gioco continua`, alive > 5, `(${alive} fotogrammi)`);
    if (alive === 0) return;
    for (const [id] of parts.filter(([, kind]) => kind === blueprint)) await click(page, `p:${id}`);
  }
  await page.screenshot({ path: 'shots/play-invent.png' });
  for (const id of ['p:crossbow', 'p:woodstock', 'p:scope']) await click(page, id);
  const guns = () => read(page, () => window.lamiera.game.world.player.gears.filter((g) => g.blueprint === 'ranged').length);
  const before = await guns();
  await click(page, 'Costruisci');
  await page.waitForFunction((n) => window.lamiera.game.world.player.gears.filter((g) => g.blueprint === 'ranged').length > n, before, { timeout: 12000 }).catch(() => undefined);
  check('assembla un’arma a distanza (legno regalato)', await guns() === before + 1);
  check('nessun errore di pagina (fabbrica)', page.problems.length === 0);
  await read(page, () => { const { sounds } = window.lamiera.game; sounds.update = () => { delete sounds.update; throw new Error('errore di prova, voluto'); }; });
  await wait(page, 200);
  const after = await frames();
  check('un errore isolato non blocca il gioco', after > 5 && page.problems.some((t) => t.includes('voluto')), `(${after} fotogrammi)`);
}

/** Tools in crates: they are stowed and taken back with a click, and stay there after reloading. */
async function stowing(browser) {
  const page = await openGame(browser, 'cassa');
  await watchUi(page);
  await stage(page, { hour: 10, at: [49.5, 54.6], gear: true });
  await read(page, () => { const { world } = window.lamiera.game; [...world.nodes.values()].filter((n) => Math.hypot(n.x - 49, n.y - 54) < 6).forEach((n) => world.removeNode(n)); world.zombies.length = 0; world.addStructure('crate', 49, 53, 0).behaviors[0].inventory.add('wood', 20); });
  const state = () => read(page, () => { const { world } = window.lamiera.game; const crate = [...world.structures.values()].filter((s) => s.defId === 'crate' && !s.wild).at(-1); return { mine: world.player.gears.map((g) => g.core), hand: world.player.gear?.core ?? null, crate: crate.behaviors[0].gears.map((g) => [g.core, g.wear]) }; });
  const open = async () => { await page.waitForFunction(() => window.lamiera.game.world.interaction.current?.prompts[0].id === 'open', null, { timeout: 4000 }); await settled(page); await click(page, 't:Apri'); await wait(page, 200); };
  const [saw, gun] = ['g:melee+sawblade+pipegrip+tesla', 'g:ranged+scattergun+padded+drum'];
  await open();
  await click(page, gun);
  await click(page, saw);
  await wait(page, 300);
  const stowed = await state();
  await page.screenshot({ path: 'shots/play-stow.png' });
  check('due clic ripongono fucile e sega, a mani nude', stowed.hand === null && stowed.mine.join() === 'hammer,spikes' && JSON.stringify(stowed.crate) === '[["scattergun",9],["sawblade",40]]', JSON.stringify(stowed));
  await page.keyboard.press('KeyQ');
  await read(page, () => window.lamiera.game.save());
  await page.reload();
  await sculpted(page);
  await watchUi(page);
  await click(page, 'slot:1');
  const loaded = await state();
  check('dopo il ricaricamento sono ancora nella cassa', JSON.stringify(loaded.crate) === JSON.stringify(stowed.crate), JSON.stringify(loaded.crate));
  await open();
  await click(page, saw);
  const back = await state();
  check('un clic la riprende e la impugna', back.hand === 'sawblade' && back.crate.length === 1 && back.mine.length === 3, JSON.stringify(back));
  await page.keyboard.press('KeyQ');
  await wait(page, 150);
  await read(page, () => { const { world } = window.lamiera.game; world.player.bag.take('wood', 999); world.player.bag.take('nails', 999); world.player.bag.add('nails', 50); });
  const visible = (key) => read(page, (k) => performance.now() - (window.spots.get(k)?.at ?? -1e9) < 200, key);
  await page.keyboard.press('KeyB');
  await wait(page, 150);
  await click(page, 'Vita');
  await click(page, 's:crate');
  await wait(page, 250);
  check('scegliendo una cassa si legge da dove arrivano i materiali', await visible('t:Presi da: Zaino, Cassa') && await visible('i:wood'));
  await read(page, () => { const { world } = window.lamiera.game; Object.assign(world.player, { x: 49.5, y: 66.5 }); });
  await page.waitForFunction(() => [...window.spots].some(([key, { at }]) => /^t:Legno: 20 in Cassa, a \d+ caselle/.test(key) && performance.now() - at < 200), null, { timeout: 3000 }).catch(() => undefined);
  check('da lontano dice in quale cassa sono e quanto dista', await read(page, () => [...window.spots].some(([key, { at }]) => /^t:Legno: 20 in Cassa, a 1[0-9] caselle/.test(key) && performance.now() - at < 300)));
  await page.screenshot({ path: 'shots/play-far.png' });
  check('nessun errore di pagina (cassa)', page.problems.length === 0);
}

/** Walls, doors, floors and roofs (given): they are picked where they are seen, rotated, moved and dismantled. */
async function anything(browser) {
  const page = await openGame(browser, 'tutto');
  await watchUi(page);
  await stage(page, { hour: 10, at: [47.5, 57.5], gear: true });
  await read(page, () => {
    const { world } = window.lamiera.game;
    [...world.nodes.values()].filter((n) => Math.hypot(n.x - 47, n.y - 55) < 10).forEach((n) => world.removeNode(n));
    [...world.structures.values()].filter((s) => Math.hypot(s.x - 47, s.y - 55) < 10).forEach((s) => world.removeStructure(s, false));
    world.zombies.length = 0;
    world.player.equipped = 0;
    [['woodwall', 45], ['woodwall', 46], ['wooddoor', 47], ['woodwall', 48], ['woodwall', 49]].forEach(([id, x]) => world.addStructure(id, x, 54, 0));
    world.addStructure('crate', 45, 53, 0);
    world.addStructure('woodfloor', 50, 56, 0);
    world.addStructure('crate', 50, 56, 0);
    for (let x = 45; x < 50; x++) world.addStructure('woodroof', x, 57, 0);
  });
  await wait(page, 900);
  const at = (layer, x, y) => read(page, ([l, a, b]) => { const s = window.lamiera.game.world[l].get(a, b); return s && { id: s.defId, rot: s.rot, turned: s.turned }; }, [layer, x, y]);
  const press = async (x, y, h) => { const p = await screenOf(page, x, y, h); await page.mouse.move(p.x, p.y); await wait(page, 100); await page.mouse.down(); await wait(page, 50); await page.mouse.up(); await wait(page, 150); };
  await page.keyboard.press('KeyB', { delay: 40 });
  await wait(page, 200);
  await press(46.5, 54.5, 1.7);
  await click(page, 't:Ruota');
  const wall = await at('body', 46, 54);
  check('un clic sulla parte alta di un muro apre il menu proprio di quello', wall.turned && wall.rot % 2 === 1, JSON.stringify(wall));
  await page.screenshot({ path: 'shots/play-turnwall.png' });
  await click(page, '×');
  await press(47.5, 54.5, 1.2);
  await click(page, 't:Ruota');
  check('gira una porta', (await at('body', 47, 54)).turned);
  await press(50.5, 56.5, 0);
  await click(page, 'Pavimento');
  await page.screenshot({ path: 'shots/play-layers.png' });
  await click(page, 't:Ruota');
  const floor = await at('floor', 50, 56);
  check('gira il pavimento sotto una cassa', floor.rot === 1 && (await at('body', 50, 56)).rot === 0, JSON.stringify(floor));
  await click(page, 't:Sposta');
  await press(51.5, 57.5, 0);
  check('sposta il pavimento e lascia la cassa', await at('floor', 50, 56) === null && (await at('floor', 51, 57))?.id === 'woodfloor' && (await at('body', 50, 56))?.id === 'crate');
  // The roof is hidden: click the tile it covers.
  await press(46.5, 57.5, 0);
  await wait(page, 700);
  await page.screenshot({ path: 'shots/play-roofs.png' });
  await click(page, 't:Ruota');
  await page.screenshot({ path: 'shots/play-roofturn.png' });
  check('gira un tetto', (await at('roof', 46, 57)).rot === 1);
  await click(page, 't:Sposta');
  await press(46.5, 58.5, 2.08);
  check('sposta un tetto', await at('roof', 46, 57) === null && (await at('roof', 46, 58))?.id === 'woodroof');
  await press(48.5, 57.5, 0);
  await click(page, 't:Smonta');
  check('smonta un tetto', await at('roof', 48, 57) === null);
  await press(45.5, 54.5, 1.7);
  await click(page, 't:Smonta');
  check('smonta il muro cliccato in alto, non la cassa dietro', await at('body', 45, 54) === null && (await at('body', 45, 53))?.id === 'crate');
  check('nessun errore di pagina (tutto)', page.problems.length === 0);
}

/** The three slots: reloading resumes from where you were; after dying or going back to the title, from dawn (clock moved by hand). The wood is given, to tell the games apart. */
async function slots(browser) {
  const page = await openGame(browser, 'partite');
  await watchUi(page);
  const days = () => read(page, () => window.lamiera.game.slots.map((slot) => slot?.day ?? null).join());
  const give = (n) => read(page, (qty) => window.lamiera.game.world.player.bag.add('wood', qty), n);
  const leave = async () => { await page.keyboard.press('KeyP'); await wait(page, 150); await click(page, 'Torna al titolo'); await click(page, 'Perdi tutto dall’ultimo salvataggio?'); };
  await page.screenshot({ path: 'shots/play-slots-empty.png' });
  await click(page, 'slot:2');
  check('una partita nuova occupa il posto scelto', await days() === ',1,', await days());
  const start = await count(page, 'wood');
  await give(9);
  await page.reload();
  await sculpted(page);
  await watchUi(page);
  await page.screenshot({ path: 'shots/play-slots-resume.png' });
  await click(page, 'slot:2');
  check('ricaricando la pagina si riprende da dove si era', await count(page, 'wood') === start + 9, `(${await count(page, 'wood')})`);
  const cost = await read(page, () => { const from = performance.now(); for (let i = 0; i < 20; i++) window.lamiera.game.suspend(); return (performance.now() - from) / 20; });
  check('mettere da parte la partita non si nota', cost < 8, `(${cost.toFixed(1)} ms)`);
  await give(24);
  await read(page, () => { const { world } = window.lamiera.game; world.zombies.length = 0; world.clock.hours = 48 + 5.49; });
  await page.waitForFunction(() => window.lamiera.game.slots[1].day === 3, null, { timeout: 5000 }).catch(() => undefined);
  check('all\'alba si salva da sola', await days() === ',3,', await days());
  await page.screenshot({ path: 'shots/play-slots-dawn.png' });
  await give(20);
  await page.keyboard.press('KeyP');
  await wait(page, 150);
  await click(page, 'Torna al titolo');
  await page.screenshot({ path: 'shots/play-slots-pause.png' });
  await click(page, 'Perdi tutto dall’ultimo salvataggio?');
  await click(page, 'slot:3');
  check('un\'altra partita va in un altro posto', await days() === ',3,1' && await count(page, 'wood') === start, await days());
  await leave();
  await page.screenshot({ path: 'shots/play-slots.png' });
  await click(page, 'slot:2');
  check('si riprende dall\'alba, senza ciò che è venuto dopo', await count(page, 'wood') === start + 33, `(${await count(page, 'wood')})`);
  await read(page, () => { const { world } = window.lamiera.game; world.combat.hurtPlayer(world, 999); });
  await wait(page, 1500);
  await page.screenshot({ path: 'shots/play-slots-death.png' });
  await page.reload();
  await sculpted(page);
  check('ricaricare da morti non evita la morte', await read(page, () => window.lamiera.game.slots[1].suspended === false));
  await watchUi(page);
  await click(page, 'slot:2');
  await give(5);
  await read(page, () => { const { game } = window.lamiera; game.suspend(); game.world.combat.hurtPlayer(game.world, 999); });
  await wait(page, 1500);
  await click(page, 'Riprova');
  check('anche da morti si riparte dall\'alba dello stesso posto', await count(page, 'wood') === start + 33 && await read(page, () => window.lamiera.game.world.player.alive));
  await leave();
  await click(page, 'Cancella');
  check('un clic solo non cancella', await days() === ',3,1', await days());
  await click(page, 'Sicuro?');
  check('il secondo clic cancella solo quella partita', await days() === ',3,', await days());
  await page.setViewportSize({ width: 960, height: 540 });
  await wait(page, 500);
  await page.screenshot({ path: 'shots/play-slots-small.png' });
  check('nessun errore di pagina (partite)', page.problems.length === 0);
}

/** Language: the player's own at first; the button changes it at once, on the title and in the pause, and the choice survives a reload. */
async function languages(browser) {
  const shown = (page, key) => read(page, (k) => performance.now() - (window.spots.get(k)?.at ?? -1e9) < 300, key);
  const german = await openGame(browser, 'lingua', undefined, 'de-DE');
  await watchUi(german);
  await wait(german, 300);
  check('un giocatore tedesco trova l\'inglese', await shown(german, 'Language: English') && await shown(german, 't:New game'));
  await german.context().close();
  const page = await openGame(browser, 'lingua', { width: 821, height: 462 }, 'it-IT');
  await watchUi(page);
  await wait(page, 300);
  check('un giocatore italiano trova l\'italiano', await shown(page, 'Lingua: Italiano') && await shown(page, 't:Nuova partita'));
  await page.screenshot({ path: 'shots/play-language-title.png' });
  await click(page, 'Lingua: Italiano');
  await wait(page, 400);
  check('il pulsante passa subito all\'inglese, senza iniziare una partita', await shown(page, 't:New game') && !await shown(page, 't:Nuova partita') && await read(page, () => window.lamiera.game.slots.every((slot) => slot === null)));
  await page.reload();
  await sculpted(page);
  check('chi non ha partite entra subito in gioco', await read(page, () => window.lamiera.game.playing && window.lamiera.game.screen === null));
  await toEmptyTitle(page);
  await watchUi(page);
  await wait(page, 300);
  check('ricaricando resta la lingua scelta', await shown(page, 'Language: English'));
  await click(page, 'slot:1');
  await page.keyboard.press('KeyP');
  // The title had the same button elsewhere: its position must be forgotten first.
  await wait(page, 300);
  await click(page, 'Language: English');
  await wait(page, 400);
  check('dalla pausa si torna all\'italiano e la pausa resta aperta', await shown(page, 't:Pausa') && await shown(page, 'Torna al titolo'));
  await page.screenshot({ path: 'shots/play-language-pause.png' });
  check('nessun errore di pagina (lingua)', page.problems.length === 0);
  await page.context().close();
}

/** With the mouse alone: marks a trench, watches it being dug, fills it with water, sets another on fire, crosses one, tows the cart, makes concrete (tools and materials are given). */
async function digging(browser) {
  const page = await openGame(browser, 'scavo');
  await watchUi(page);
  await stage(page, { hour: 10, at: [40.5, 58.5], weather: 'clear', earth: [] });
  await read(page, async () => {
    const { Gear } = await import('/src/domain/model/Gear.ts');
    const { world } = window.lamiera.game;
    world.zombies.length = 0;
    world.ground.fill({ x: 30, y: 50, w: 21, h: 17 }, 'dirt');
    world.player.receive(new Gear('melee', ['shovel', 'stick', 'none']));
    world.player.receive(new Gear('melee', ['hammer', 'stick', 'none']));
    Object.entries({ dirtywater: 8, fuel: 3 }).forEach(([id, n]) => world.player.bag.add(id, n));
  });
  const pits = () => read(page, () => [...window.lamiera.game.world.structures.values()].filter((s) => s.def.dug).map((s) => ({ x: s.rect.x, y: s.rect.y, water: s.behaviors[0].water, fuel: s.behaviors[0].fuel, burning: s.behaviors[0].burning })));
  const marks = () => read(page, () => [...window.lamiera.game.world.nodes.values()].filter((n) => n.def.becomes).length);
  const drag = async (x1, x2, y) => {
    const [from, to] = [await screenOf(page, x1, y), await screenOf(page, x2, y)];
    await page.mouse.move(from.x, from.y);
    await wait(page, 80);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 6 });
    await wait(page, 80);
    await page.mouse.up();
    await wait(page, 150);
  };
  /** Points at a trench and clicks one of its entries. */
  const use = async (x, y, entry) => {
    const spot = await screenOf(page, x, y);
    await page.mouse.move(spot.x, spot.y);
    await wait(page, 200);
    await click(page, `t:${entry}`);
    await wait(page, 200);
  };
  const near = async (x, y) => {
    await page.mouse.move(800, 200);
    await read(page, ([a, b]) => { const { world } = window.lamiera.game; world.orders.cancel(); Object.assign(world.player, { x: a, y: b }); }, [x, y]);
    await settled(page);
    await wait(page, 100);
  };
  await settled(page);
  const menu = await read(page, () => ({ x: window.innerWidth, y: window.innerHeight }));
  await page.mouse.click(menu.x - 285, menu.y - 60, { delay: 50 });
  await wait(page, 200);
  await click(page, 'Difesa');
  await click(page, 's:trench');
  await drag(38.5, 43.5, 56.5);
  const marked = await marks();
  await page.screenshot({ path: 'shots/play-dig.png' });
  check('un trascinamento segna sei caselle da scavare (pala regalata)', marked + (await pits()).length === 6, `(${marked})`);
  await click(page, 'Chiudi');
  await page.waitForFunction(() => [...window.lamiera.game.world.structures.values()].filter((s) => s.def.dug).length === 6, null, { timeout: 45000 }).catch(() => undefined);
  const dug = await pits();
  check('le scava tutte da solo, una dopo l’altra', dug.length === 6 && await marks() === 0, await trail(page));
  check('dallo scavo escono terra, sabbia e pietra', await count(page, 'soil') >= 12 && await count(page, 'sand') >= 12 && await count(page, 'stone') >= 12);
  await near(41.5, 58);
  await use(41.5, 56.5, 'Versa acqua sporca');
  await wait(page, 800);
  const flooded = await pits();
  check('un clic lo riempie d’acqua, da un capo all’altro', flooded.every((p) => p.water > 0.8), JSON.stringify(flooded.map((p) => p.water.toFixed(2))));
  await page.screenshot({ path: 'shots/play-water.png' });
  await read(page, () => { const { world } = window.lamiera.game; for (let x = 38; x < 44; x++) world.addStructure('trench', x, 61, 0); });
  await read(page, () => window.lamiera.view.bind(window.lamiera.game.world));
  await near(41.5, 59.6);
  await use(41.5, 61.5, 'Versa benzina');
  check('un clic versa la benzina', (await pits()).filter((p) => p.y === 61).every((p) => p.fuel > 0.3));
  await use(41.5, 61.5, 'Dai fuoco');
  await wait(page, 1200);
  const blazing = await pits();
  await page.screenshot({ path: 'shots/play-fire.png' });
  check('un clic le dà fuoco, e il fuoco corre lungo tutto il fossato', blazing.filter((p) => p.y === 61).every((p) => p.burning) && blazing.filter((p) => p.y === 56).every((p) => !p.burning));
  await near(41.5, 58);
  const over = await screenOf(page, 41.5, 54.5);
  await page.mouse.click(over.x, over.y, { button: 'right', delay: 50 });
  const crossed = await page.waitForFunction(() => window.lamiera.game.world.player.y < 55.2, null, { timeout: 9000 }).then(() => true, () => false);
  check('col destro si attraversa il fossato', crossed, await trail(page));
  await read(page, () => { const { world } = window.lamiera.game; world.addStructure('cart', 42, 52, 0); });
  await near(41.5, 53.6);
  await use(42.5, 52.5, 'Traina');
  check('un clic aggancia il carretto', await read(page, () => window.lamiera.game.world.towing.cart !== null));
  await read(page, () => { const { world } = window.lamiera.game; world.give('stone', 30, world.player); });
  const away = await screenOf(page, 36.5, 53.5);
  await page.mouse.click(away.x, away.y, { button: 'right', delay: 50 });
  await wait(page, 1800);
  await page.screenshot({ path: 'shots/play-cart.png' });
  check('segue il giocatore e porta le pietre', await read(page, () => { const { towing, player } = window.lamiera.game.world; return Math.hypot(towing.at.x - player.x, towing.at.y - player.y) < 1.8 && towing.load.count('stone') === 30 && towing.at.x < 41; }));
  await click(page, 'Molla qui');
  check('il pulsante lo lascia lì', await read(page, () => window.lamiera.game.world.towing.cart === null && [...window.lamiera.game.world.structures.values()].some((s) => s.defId === 'cart')));
  await read(page, () => { const { world } = window.lamiera.game; const { x, y } = world.player; world.addStructure('mixer', Math.floor(x) + 2, Math.floor(y) - 1, 0); world.addStructure('generator', Math.floor(x) + 2, Math.floor(y) + 2, 0).behaviors.forEach((b) => { if ('left' in b) b.left = 500; }); });
  await wait(page, 600);
  await read(page, () => window.lamiera.game.world.crafting.craft('concrete'));
  await wait(page, 700);
  await page.screenshot({ path: 'shots/play-mixer.png' });
  await page.waitForFunction(() => window.lamiera.game.world.atHand.count('concrete') >= 4, null, { timeout: 15000 }).catch(() => undefined);
  check('la betoniera accesa fa il calcestruzzo', await read(page, () => { return window.lamiera.game.world.atHand.count('concrete') === 4; }));
  check('nessun errore di pagina (scavo)', page.problems.length === 0);
  await page.context().close();
}

/** Missions: the last step of each is played with the mouse, except the kill. Then the crate, death, the reload and the prize of the week. */
async function missions(browser) {
  const page = await openGame(browser, 'missioni');
  await stage(page, { hour: 9, base: true, at: [46.5, 65.5], weather: 'clear' });
  await watchUi(page);
  const board = () => read(page, () => { const { board: b } = window.lamiera.game; return { counts: b.daily.map((m) => m.count), done: b.dayDone, crate: b.crate, weekly: b.weekly.count, prize: b.owns('throne') }; });
  await read(page, async () => {
    const { Gear } = await import('/src/domain/model/Gear.ts');
    const { board: b, world } = window.lamiera.game;
    world.zombies.length = 0;
    world.player.gears.push(new Gear('melee', ['hammer', 'stick', 'none']));
    world.player.bag.add('wood', 40);
    b.state.daily = [{ id: 'forage', count: 2 }, { id: 'build', count: 19 }, { id: 'slaughter', count: 19 }];
    b.state.weekly = { id: 'sets', count: 2 };
    world.addNode('shrub', 48, 66);
  });
  await settled(page);
  await click(page, 't:Randagio');
  await page.screenshot({ path: 'shots/play-missions.png' });
  check('un clic sulla targa apre le missioni di oggi', await read(page, () => window.lamiera.game.screen?.constructor.name === 'MissionsScreen'));
  const [, second] = await read(page, () => window.lamiera.game.board.daily.map((m) => m.def.id));
  await read(page, () => { window.kept = structuredClone(window.lamiera.game.board.state.daily); });
  await click(page, 'Cambia');
  check('una missione si cambia con un clic, una volta al giorno', await read(page, (id) => { const { board: b } = window.lamiera.game; const changed = b.daily.some((m, i) => m.def.id !== window.kept[i].id); b.state.daily = window.kept; return changed && !b.canSwap(0) && id === 'build'; }, second));
  await click(page, 'Medaglie');
  await wait(page, 200);
  check('la seconda pagina mostra le medaglie', await read(page, () => performance.now() - (window.spots.get('t:Boscaiolo')?.at ?? -1e9) < 200));
  await click(page, '×');
  const bush = await screenOf(page, 48.5, 66.5);
  await page.mouse.click(bush.x, bush.y, { button: 'right', delay: 50 });
  await page.waitForFunction(() => window.lamiera.game.board.daily[0].done, null, { timeout: 6000 }).catch(() => undefined);
  check('raccogliere un cespuglio compie la prima', (await board()).counts[0] === 3);
  await wait(page, 350);
  await page.screenshot({ path: 'shots/play-missions-note.png' });
  check('l’avviso dice quanti punti vale', await read(page, () => performance.now() - (window.spots.get('t:+20 PE')?.at ?? -1e9) < 200));
  await page.keyboard.press('KeyB');
  await wait(page, 150);
  await click(page, 'Arredo');
  check('un premio non ancora vinto non è nel menu', await read(page, () => performance.now() - (window.spots.get('t:Trono di lamiera')?.at ?? -1e9) > 200));
  await placeNear(page, 's:chair', 'chair');
  await click(page, 'Chiudi');
  check('costruire una sedia compie la seconda', (await board()).counts[1] === 20);
  await read(page, async () => { const { Zombie } = await import('/src/domain/model/Zombie.ts'); const { world } = window.lamiera.game; const z = new Zombie(world.nextId(), 'walker', world.player.x + 9, world.player.y, false, 0.5); world.zombies.push(z); world.combat.hurtZombie(z, { damage: 999, angle: 0, knockback: 0, burn: 0, shock: 0 }); });
  await wait(page, 700);
  const all = await board();
  await page.screenshot({ path: 'shots/play-missions-done.png' });
  check('finite tutte c’è una cassa, e la settimana è vinta', all.done && Object.keys(all.crate ?? {}).sort().join() === 'grade,source' && all.weekly === 3 && all.prize, JSON.stringify(all));
  check('coi punti si sale di grado', await read(page, () => window.lamiera.game.board.career.rank === 3 && performance.now() - (window.spots.get('t:NUOVO GRADO')?.at ?? -1e9) < 200));
  await read(page, () => window.lamiera.game.save());
  const bag = () => read(page, () => JSON.stringify(window.lamiera.game.world.player.bag.toJSON()));
  const before = await bag();
  const open = async () => { await click(page, 't:Cassa da aprire'); await click(page, 'Apri la cassa'); };
  await open();
  check('un clic la apre e riempie lo zaino', await bag() !== before);
  await wait(page, 2600);
  await page.screenshot({ path: 'shots/play-missions-open.png' });
  await wait(page, 2800);
  const opened = await bag();
  await page.screenshot({ path: 'shots/play-missions-rank.png' });
  await click(page, 'Apri la cassa');
  check('dopo quella del giorno si apre quella del grado', await bag() !== opened);
  await click(page, '×');
  await read(page, () => { const { world } = window.lamiera.game; world.combat.hurtPlayer(world, 999); });
  await wait(page, 1500);
  await click(page, 'Riprova');
  check('chi muore prima dell’alba la ritrova', await bag() === before && (await board()).crate?.source === 'day');
  await open();
  await click(page, '×');
  check('e dentro ci sono le stesse cose', await bag() === opened);
  await read(page, () => window.lamiera.game.suspend());
  await page.reload();
  await sculpted(page);
  await watchUi(page);
  await wait(page, 300);
  await page.screenshot({ path: 'shots/play-missions-title.png' });
  check('il titolo ricorda le missioni di oggi', await read(page, () => performance.now() - (window.spots.get('t:Raccogli 3 cespugli di bacche')?.at ?? -1e9) < 200));
  await click(page, 'slot:1');
  check('riaprendo il gioco le missioni sono rimaste, e la cassa non si riapre', (await board()).done && (await board()).crate?.source === 'rank' && await bag() === opened);
  await read(page, () => { const { world } = window.lamiera.game; ['scrap', 'cloth'].forEach((id) => world.player.bag.add(id, 20)); });
  await page.keyboard.press('KeyB');
  await wait(page, 150);
  await click(page, 'Arredo');
  for (let i = 0; i < 12; i++) { await page.mouse.move(400, 800); await page.mouse.wheel(0, 200); }
  await wait(page, 200);
  check('il trono vinto si costruisce', await placeNear(page, 's:throne', 'throne'));
  await page.screenshot({ path: 'shots/play-throne.png' });
  check('nessun errore di pagina (missioni)', page.problems.length === 0);
  await page.context().close();
}

/** A new graphics level takes over only when its shaders are built. */
const graphicsReady = (page) => page.waitForFunction(() => !window.lamiera.view.changingQuality, null, { timeout: 15000 });

/** The graphics button, on the title and in the pause; the automatic choice is fed slow frames, as on a weak computer. */
async function graphics(browser) {
  const page = await openGame(browser, 'grafica');
  await stage(page, { hour: 21, base: true, at: [44.5, 64.5], torch: true, zombies: 12 });
  const state = () => read(page, () => { const { game, view } = window.lamiera; const { sun } = view.atmosphere; return { mode: game.graphics.mode, level: game.graphics.level, ratio: view.stage.ratio, shadow: sun.castShadow, lamps: view.lights.lights.length }; });
  const stored = () => read(page, () => JSON.parse(localStorage.getItem('lamiera.settings')));
  await page.keyboard.press('KeyP');
  await watchUi(page);
  await wait(page, 300);
  // Shaders not built in advance would be born together with the change, stopping the game.
  await read(page, () => {
    const { game, view } = window.lamiera;
    const { programs } = view.stage.renderer.info;
    window.change = { waited: 0, late: 0 };
    const frame = game.frame;
    let known = 0;
    game.frame = (dt) => {
      if (view.changingQuality) { window.change.waited += 1; known = programs.length; }
      frame.call(game, dt);
      if (known > 0 && !view.changingQuality) window.change.late = Math.max(window.change.late, programs.length - known);
    };
  });
  await click(page, 'Grafica: alta');
  await graphicsReady(page);
  await wait(page, 500);
  const change = await read(page, () => window.change);
  check('mentre si prepara il nuovo livello il gioco continua, e al cambio è tutto pronto', change.waited > 0 && change.late === 0, JSON.stringify(change));
  const medium = await state();
  check('dalla pausa si passa alla grafica media', medium.level === 'medium' && medium.shadow && medium.lamps === 6, JSON.stringify(medium));
  await click(page, 'Grafica: media');
  await graphicsReady(page);
  const low = await state();
  check('poi alla bassa: meno pixel e niente ombre', low.level === 'low' && low.ratio === 0.75 && !low.shadow && low.lamps === 4, JSON.stringify(low));
  check('la scelta è salvata', (await stored()).graphics === 'low');
  await click(page, 'Grafica: bassa');
  await wait(page, 500);
  check('infine torna automatica, partendo dalla più alta', (await state()).mode === 'auto' && (await stored()).graphics === null, JSON.stringify(await state()));
  await read(page, () => { const { graphics: choice } = window.lamiera.game; for (let i = 0; i < 200 && choice.level === 'high'; i++) choice.frame(0.05); });
  check('se il computer rallenta, l\'automatica si abbassa e se lo ricorda', (await state()).level !== 'high' && (await stored()).autoGraphics === (await state()).level, JSON.stringify(await state()));
  await graphicsReady(page);
  await wait(page, 500);
  await page.screenshot({ path: 'shots/play-graphics.png' });
  await page.reload();
  await sculpted(page);
  const back = await state();
  check('ricaricando riparte dal livello trovato', back.mode === 'auto' && back.level !== 'high', JSON.stringify(back));
  check('nessun errore di pagina (grafica)', page.problems.length === 0);
  await page.context().close();
}

/** Nothing is prepared in the middle of a game: shaders, bodies and icons are all ready when the loading ends. It counts them, because times depend on how busy the computer is. */
async function smoothness(browser) {
  const page = await openGame(browser, 'scatti');
  // The first time a shader is used its outcome is read, and the game waits for the graphics card.
  await read(page, () => {
    const gl = window.lamiera.view.stage.renderer.getContext();
    const original = gl.getProgramInfoLog;
    window.firstUses = 0;
    gl.getProgramInfoLog = function (program) { window.firstUses += 1; return original.call(this, program); };
  });
  for (const level of ['high', 'low']) {
    await read(page, (wantedLevel) => { const { game } = window.lamiera; for (let i = 0; i < 4 && game.graphics.mode !== wantedLevel; i++) game.switchGraphics(); }, level);
    await graphicsReady(page);
    await stage(page, { day: 2, hour: 9, base: true, at: [44.5, 64.5] });
    await wait(page, 800);
    const count = () => read(page, () => { const { view } = window.lamiera; return { programs: view.stage.renderer.info.programs.length, crowds: view.characters.crowd.crowds.size, firstUses: window.firstUses }; });
    const before = await count();
    await read(page, () => { const { world, build } = window.lamiera.game; world.weather.state = 'rain'; world.weather.until = 999; world.player.torch = true; build.active = true; });
    await wait(page, 400);
    await read(page, () => {
      const { game, view } = window.lamiera;
      const [a, b] = [...game.world.structures.values()];
      game.build.chosen = a;
      view.cables.meshes.push(view.cables.hang(a, b));
    });
    await wait(page, 400);
    await read(page, async () => {
      const { Zombie } = await import('/src/domain/model/Zombie.ts');
      const { ZOMBIES } = await import('/src/config/zombies.ts');
      const { world, build } = window.lamiera.game;
      build.exit();
      world.clock.hours = 45;
      Object.keys(ZOMBIES).forEach((kind, i) => [0.1, 0.4, 0.7, 0.95].forEach((look, j) => world.zombies.push(new Zombie(world.nextId(), kind, 38 + i * 1.5, 66 + j, false, look))));
      world.combat.slay(world.zombies[0], 0);
    });
    await wait(page, 800);
    const after = await count();
    check(`grafica ${level}: pioggia, torcia, costruzione, cavi e zombie non preparano niente di nuovo`, after.programs <= before.programs && after.crowds === before.crowds && after.firstUses === before.firstUses, JSON.stringify({ before, after }));
  }
  const missing = await read(page, async () => {
    const { catalogueIcons } = await import('/src/view/catalogueIcons.ts');
    return catalogueIcons().filter((id) => !window.lamiera.view.icons.ready.has(id));
  });
  check('tutte le icone sono pronte prima di aprire un menu', missing.length === 0, missing.join(' '));
  check('nessun errore di pagina (scatti)', page.problems.length === 0);
  await page.context().close();
}

const SCENARIOS = { giorno: firstDay, costruzione: fortress, svago: leisure, mouse: touching, ordini: ordering, comandi: handling, portatile: touchpad, tutorial: guided, vigilia: eve, mattino: morning, mappa: mapping, fabbrica: inventing, cassa: stowing, tutto: anything, partite: slots, lingua: languages, scavo: digging, missioni: missions, grafica: graphics, scatti: smoothness };
const wanted = process.argv.slice(2);
const chosen = (name) => wanted.length === 0 || wanted.includes(name);
await Promise.all(Object.entries(SCENARIOS).filter(([name]) => chosen(name)).map(([name, run]) => guard(name, run)));
if (chosen('orda')) await guard('orda', horde);
await browser.close();
console.log(failures.length === 0 ? 'Partita di prova superata' : `Falliti: ${failures.length}`);
process.exitCode = failures.length === 0 ? 0 : 1;
