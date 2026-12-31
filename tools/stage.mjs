/** Demo shelter: placed directly in the domain, around (46, 56). */
const BASE = {
  walls: 'woodwall', x: 40, y: 52, w: 13, h: 9,
  items: [['bed', 41, 53, 0], ['bookshelf', 44, 53, 0], ['stove', 46, 53, 0], ['couch', 41, 57, 0], ['radio', 43, 57, 0], ['computer', 49, 53, 0], ['arcade', 51, 53, 0], ['workbench', 48, 58, 0], ['table', 45, 56, 0], ['chair', 46, 56, 1],
    ['lamp', 47, 55, 0], ['pottedplant', 41, 59, 0], ['crate', 51, 59, 0], ['locker', 51, 57, 1], ['guitar', 43, 59, 0],
    ['generator', 55, 53, 0], ['batterybank', 55, 55, 0], ['pole', 54, 58, 0], ['pole', 48, 61, 0], ['pole', 41, 61, 0], ['planter', 41, 63, 0], ['planter', 44, 63, 0], ['raincollector', 47, 63, 0], ['turret', 38, 57, 0], ['ballista', 38, 53, 0], ['campfire', 50, 64, 0], ['hottub', 54, 61, 0], ['neon', 48, 62, 0], ['gnome', 45, 62, 0], ['spotlight', 38, 62, 0], ['windmill', 57, 57, 0], ['solar', 55, 65, 0]],
};

/** Prepares a scene by writing into the domain of the open game. */
export async function stage(page, scene) {
  await page.evaluate(async ({ scene, base }) => {
    const { WorldGenerator } = await import('/src/domain/WorldGenerator.ts');
    const { STRUCTURES } = await import('/src/config/structures.ts');
    const { ITEMS } = await import('/src/config/items.ts');
    const { Gear } = await import('/src/domain/model/Gear.ts');
    const { Zombie } = await import('/src/domain/model/Zombie.ts');
    const { game } = window.lamiera;
    // The guide for new players would end up in every image.
    if (!scene.tutorial) game.skipTutorial();
    const world = new WorldGenerator(12).generate();
    world.clock.hours = ((scene.day ?? 2) - 1) * 24 + (scene.hour ?? 9);
    if (scene.plan) world.horde.plan = { day: scene.day ?? 2, known: false, ...scene.plan };
    if (scene.weather) { world.weather.state = scene.weather; world.weather.until = 999; }
    const { player } = world;
    // Missions of the player, not of the game: `won` weekly ones completed, `daily: 'done'` for those of today.
    if (scene.missions) {
      const { board } = game;
      if (scene.missions.xp) board.career.state.xp = scene.missions.xp;
      if (scene.missions.medals) Object.assign(board.career.state.medals, scene.missions.medals);
      if (scene.missions.won) board.state.won = scene.missions.won;
      if (scene.missions.daily === 'done') { board.state.daily.forEach((task) => { task.count = 999; }); board.completeDay(); }
    }
    if (scene.base) {
      const area = { x: base.x - 6, y: base.y - 3, w: base.w + 14, h: base.h + 10 };
      const inside = (o) => o.rect.x < area.x + area.w && o.rect.x + o.rect.w > area.x && o.rect.y < area.y + area.h && o.rect.y + o.rect.h > area.y;
      [...world.nodes.values()].filter(inside).forEach((n) => world.removeNode(n));
      [...world.structures.values()].filter(inside).forEach((s) => world.removeStructure(s, false));
      const wall = scene.walls ?? base.walls;
      for (let y = base.y; y < base.y + base.h; y++) for (let x = base.x; x < base.x + base.w; x++) {
        const edge = x === base.x || y === base.y || x === base.x + base.w - 1 || y === base.y + base.h - 1;
        world.addStructure(x > 47 ? 'tilefloor' : 'woodfloor', x, y, 0);
        if (!edge) world.addStructure('scraproof', x, y, 0);
        else world.addStructure(x === 46 && y === base.y + base.h - 1 ? 'wooddoor' : (x % 5 === 3 && y !== base.y ? 'loophole' : wall), x, y, 0);
      }
      for (const [x, y] of [[41, 56], [42, 56], [41, 57], [42, 57], [41, 58], [42, 58]]) { const f = world.floor.get(x, y); world.removeStructure(f, false); world.addStructure('rug', x, y, 0); }
      for (let i = 0; i < 9; i++) { world.addStructure('spikes', 36, 52 + i, 1); if (i !== 4) world.addStructure('barbedwire', 34, 52 + i, 1); }
      for (let i = 0; i < 6; i++) world.addStructure('stringlights', 40 + i, 62, 0);
      base.items.forEach(([id, x, y, rot]) => { if (!STRUCTURES[id]) throw new Error(id); world.addStructure(id, x, y, rot); });
      world.structures.forEach((s) => s.behaviors.forEach((b) => { if ('left' in b) b.left = 900; if ('ammo' in b) b.ammo = 200; if ('growth' in b) { b.growth = 0.85; b.water = 1; } if ('charge' in b) b.charge = 9000; }));
      game.view.world = world;
    }
    // Materials in the containers: [x, y, items]; where there is none, a crate is placed.
    (scene.stores ?? []).forEach(([x, y, items]) => {
      const store = world.body.get(x, y) ?? world.addStructure('crate', x, y, 0);
      Object.entries(items).forEach(([id, qty]) => store.behaviors.find((b) => b.inventory).inventory.add(id, qty));
    });
    if (scene.at) [player.x, player.y] = scene.at;
    // Earthworks around the player, on cleared ground: [structure, dx, dy, rot, saved state of its first behavior].
    if (scene.earth) {
      const [cx, cy] = [Math.floor(player.x), Math.floor(player.y)];
      const near = (o) => Math.abs(o.x - cx) < 11 && Math.abs(o.y - cy) < 9;
      [...world.nodes.values()].filter(near).forEach((n) => world.removeNode(n));
      [...world.structures.values()].filter(near).forEach((s) => world.removeStructure(s, false));
      for (const [id, dx, dy, rot = 0, state] of scene.earth) {
        if (STRUCTURES[id]) { const s = world.addStructure(id, cx + dx, cy + dy, rot); if (state) s.behaviors[0].load(state); }
        else world.addNode(id, cx + dx, cy + dy, 0);
      }
    }
    if (scene.cart) {
      const cart = world.addStructure('cart', Math.floor(player.x) - 1, Math.floor(player.y), 0);
      cart.behaviors.find((b) => b.inventory)?.inventory.add('stone', scene.cart);
      world.towing.hitch(cart);
    }
    if (scene.gear) {
      player.gears.push(new Gear('melee', ['hammer', 'stick', 'none']), new Gear('melee', ['sawblade', 'pipegrip', 'tesla'], 40), new Gear('ranged', ['scattergun', 'padded', 'drum'], 9), new Gear('melee', ['spikes', 'bat', 'torch']));
      player.equipped = 2;
      Object.keys(ITEMS).forEach((id, i) => player.bag.add(id, 6 + (i * 7) % 23));
    }
    for (let i = 0; i < (scene.zombies ?? 0); i++) world.zombies.push(new Zombie(world.nextId(), i % 9 === 0 ? 'brute' : i % 3 === 0 ? 'runner' : 'walker', player.x - 3.6 - (i % 6) * 1.2, player.y - 5 + Math.floor(i / 6) * 2.1, true, (i * 0.137) % 1));
    (scene.foes ?? []).forEach(([kind, dx, dy], i) => world.zombies.push(new Zombie(world.nextId(), kind, player.x + dx, player.y + dy, true, (0.31 + i * 0.137) % 1)));
    if (scene.zombies || scene.foes) world.horde.active = true;
    player.torch = !!scene.torch;
    game.adopt(world);
    // Report already prepared: it opens by itself as soon as you play. Damage and piles are set by hand.
    if (scene.report) {
      world.night.load({ running: null, fallen: [], pending: { day: 6, kind: 'pincer', size: 31, slain: {}, absorbed: {}, lost: {}, hurt: 0, spoils: 0, ...scene.report } });
      [...world.structures.values()].filter((s) => !s.wild).forEach((s, i) => { if (i % 4 === 0) s.hp *= 0.55; });
    }
    (scene.piles ?? []).forEach(([id, dx, dy]) => world.addNode(id, Math.floor(player.x + dx), Math.floor(player.y + dy), 0));
    if (scene.play !== false) { game.startPlaying(); game.save(); }
    if (scene.build) { game.build.active = true; game.build.category = scene.build; }
    // The most crowded menu: a broken object, with floor and roof, with a long refund and too far away.
    if (scene.held) game.build.choose(scene.held);
    if (scene.menu) { const seen = world.body.get(...(scene.menu === true ? [49, 53] : scene.menu)); seen.hp *= 0.4; const at = { x: seen.x, y: seen.y }; game.build.update(world, { cursor: at, pressed: at, seen }, { clicked: true, released: false }, true); }
    if (scene.screen === 'pause') { const { PauseScreen } = await import('/src/ui/screens/TitleScreens.ts'); game.open(new PauseScreen()); }
    else if (scene.screen === 'missions') { const { MissionsScreen } = await import('/src/ui/screens/MissionsScreen.ts'); const s = new MissionsScreen(game.board.career.xp); if (scene.tab) s.tab = scene.tab; game.open(s); }
    else if (scene.screen) { const { CraftScreen } = await import('/src/ui/screens/CraftScreen.ts'); const { BagScreen } = await import('/src/ui/screens/BagScreen.ts'); game.open(scene.screen === 'bag' ? new BagScreen() : new CraftScreen(scene.screen === 'invent' ? 'invent' : 'recipes')); }
    // `dead`: true, or what killed the player.
    if (scene.dead) world.combat.hurtPlayer(world, 999, scene.dead === true ? undefined : scene.dead);
  }, { scene, base: BASE });
}
