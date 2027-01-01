# LAMIERA

Survival, building and defense in a world gone to rust. TypeScript, Three.js, Vite. Everything is drawn by code: no images, no models and no sounds come from files. The page holds only two canvases (the WebGL world and the 2D interface).

## Getting started

```
npm install
npm run dev        # http://localhost:5180
npm run check      # lint, tests, build in dist/
npm run test:play  # test games with real keyboard and mouse, while `npm run dev` is running
npm run shots      # screenshots of the main scenes in shots/, while `npm run dev` is running
npm run build:crazygames   # the folder to upload to CrazyGames, dist-crazygames/
```

## How to play

A day lasts 10 minutes. On the first night, less than six minutes into the game, a **vanguard** of four walkers comes, announced at noon (`HORDES.opening`). From the second night on, every two days at 22:00 a horde arrives, larger each time. At dawn you already know which side it will come from and what kind it is; a working radio also reveals who is coming. When five or fewer are left, the panel points at the nearest one; whoever gets stuck far away comes back from another side, so that a horde always ends.

| Horde | From night | What changes |
| --- | --- | --- |
| Vanguard | 1 only | few and slow, to learn how it works |
| Normal | 2 | a bit of everything |
| Runner pack | 4 | fewer, but all fast |
| In the fog | 4 | turrets see only 60% as far |
| Pincer attack | 6 | from two opposite sides |
| Colossus | 10 | few, plus an armored beast that fears fire, mines and heavy blows |

The **saboteur** (from night 6) goes for running generators and lit lamps: turning them off hides them. The **bloater** (from night 8) bursts against walls: hit it from afar, while it is among its own.

After a horde the fallen leave piles to pick up with a click: the larger the horde, the more there are, and the big ones leave a box of valuable parts. The next horde sweeps away whatever is left. In the morning the **report** opens: who killed whom, what held, what was destroyed. From there, or with T, you **repair everything** you built by paying the materials; if they are not enough, walls and defenses come first. During a horde you can only repair piece by piece.

- **Move with the mouse**: a right click sends the character there, around obstacles; held down, the character follows the cursor; two clicks, at a run. On an object, the character walks there and uses it, picks it up or takes it down completely; on a zombie, chases and attacks it, then turns to whoever is close. A left click on something far away also walks there, as long as no dead are near. A ring on the ground marks the current order.
- **Use**: near an object its actions appear, ready to be clicked; a click on the object performs the first one. With the dead close by, a click goes back to striking, and E and G remain.
- **Gather**: branches and scrap by hand, trees and wrecks with blows, cabinets and vans by searching them. A ruined wall, when clicked, is dismantled and gives rubble (you need the hammer).
- **Invent**: tools and weapons are assembled from parts (head + handle + mod, or mechanism + stock + mod).
- **Build**: 72 structures (plus four to win) on a grid, in layers (floor, walls and objects, roof). Dragging lays rows and areas.
- **Long lists** (`ui/kit/Shelf.ts`): the wheel or two fingers on a touchpad, the arrows at the ends, or the bar to drag. Arrows and bar are there only when not everything fits.
- **Move, rotate, dismantle**: while building, click something you built and a menu opens next to it with everything you can do; if its tile also has a floor or a roof, you switch between them there. Moving is free, even far away, and keeps contents, damage and charge; not during a horde, and ruins can only be dismantled. Dismantling gives back part of the materials. A wall rotated by hand stops following its neighbours until it is rotated again or moved. You need the hammer. V, R and Del are optional shortcuts for what is under the cursor.
- **Dig**: with a shovel (or, more slowly, a pickaxe) choose the trench in the Defense tab and drag over dirt or grass, not asphalt or concrete. The character digs the marked tiles one after the other; going over them again clears the marks. Soil, sand, clay, stone and some iron ore come out. Digging costs energy.
- **Trenches**: they slow whoever crosses them. Point at one and click what to pour in: dirty water (rain fills them too) slows more and puts out whoever is burning; gasoline waits until you, a burning zombie or an incendiary shot sets it alight, and then the fire runs along the whole trench. Water and gasoline spread through joined trenches. A floor on top makes a bridge, for you and for the dead. A trench cannot be moved: it is filled in with soil.
- **Earth and concrete**: soil makes earthworks, sand makes sandbags and glass, clay makes bricks, ore makes scrap. The concrete mixer (30 W) turns sand, stone and dirty water into concrete, for the toughest wall.
- **Tow**: a cart follows you once hitched, and heavy materials you gather go straight into it. The fuller it is, the slower you walk. The button above the tools leaves it where it is; dodging lets go of it. What it carries counts for building and crafting.
- **Store**: with a crate or a locker open, a click passes items and tools from one side to the other. Each container has a few places for tools, which keep their wear. Within 9 tiles of it, building, repairing and crafting use its materials directly; food, medicine, ammo and seeds must be in the bag.
- **Materials**: under the cost of what you are choosing, one line says which containers it will be taken from or, if something is missing, which one has it and how far it is; pointing at a material lists every place that holds it. While building, tags on the containers show what they hold: green ones are in use, a red one is too far.
- **Areas**: while building, the piece in hand, pointed at or clicked shows on the ground how far it reaches: where a crate or a bench can be used, where a turret shoots, where a pole gives power. With something that needs power in hand, the blue area is where it would connect. The radii come from `domain/systems/areas.ts`, the same constants the rules use.
- **Find your way**: the map is crafted by hand (3 cloth, 1 wood) and, kept in the bag, turns on the minimap, rotated like the view. M opens it full size: that is where markers are pinned (1 scrap and 1 cloth make 3), with four symbols. Distant ones stay on the edge of the minimap and show the direction.
- **Power**: generators, sun and wind; poles extend the grid. If there is not enough power, defenses come first.
- **Live**: hunger, thirst, energy and morale. High morale speeds up work and blows; repeating the same pastime gives less and less. The computer and the arcade cabinet hold real minigames.
- **Keep quiet**: the noise of shots, generators and work attracts wanderers.

| Key | Action | Key | Action |
| --- | --- | --- | --- |
| Right click, twice to run | go there, use or attack what you click | B | build |
| Left click | use what you click, or strike toward the cursor | C | craft and invent |
| WASD, Shift | walk, run (optional) | I | bag |
| Space | dodge | R | rotate the piece in hand or the object pointed at (while building) |
| E / G | use (optional) | F | torch |
| 1–6 | tool in hand | Z / X, wheel held down, arrows beside the clock | turn the view; the wheel, two fingers or a pinch on a touchpad zoom |
| 7 / 8 / 9 | eat, drink, heal | T | repair the whole shelter |
| P | pause, controls, language | V / Del | while building: move / dismantle what you point at |
| M | map and markers | | |

## Missions

Three missions a day, one easy, one medium and one hard, shown under the current objective once the tutorial is over; a click opens them. They follow the player's real calendar, not the days of the game, and count in whichever of the three games is being played. All three done give a crate; every seventh is a rich one, and skipping days loses nothing: you carry on from the same place in the round.

The mission of the week does not expire: once done, the next one comes the following Monday. The first four win a decoration (scrap throne, disco ball, aquarium, scrap phoenix) that can then be built from the Decor tab in every game; after those, a rich crate.

Missions, objectives and medals give points, and points make ranks: ten of them, from Stray to Scrap sovereign, each with a crate of its own. Ten medals (bronze, silver, gold) count what is done over all the games. Objectives pay once: starting again does not give the points twice. One mission a day can be swapped, if it is not to your liking.

A closed crate never tells what is inside. The contents are drawn from `CRATES` (`config/missions.ts`) when it is won, not when it is opened: dying and opening it again gives the same things. Now and then a common crate turns out to be a rich one. Crates are only earned by playing, never sold.

While playing, every step forward shows up under the missions plate (`ui/screens/MissionFeed.ts`), with a sound and sparks when something is won. `ui/screens/MissionsScreen.ts` holds the rank, the crate being opened, the path of the seven crates and the medals.

The rules are in `domain/missions/`. `MissionBoard` listens to the events of the current world and knows nothing about where it is stored or what time it is: both come from outside (`infra/MissionRepository.ts`, key `lamiera.missions`). The draw depends on the date and on how far the objectives have got, so nobody is asked for turrets before having power; moving to a younger game changes the missions not started yet. A crate is opened inside a game: whoever dies before the next save goes back to a checkpoint without its contents, and finds the crate to open again (`World.deliveries`).

## Tutorial

New players learn while playing: an animated mouse shows which button to press, on the real thing to click, first in the world and then in the menus. Four lessons (wood, scrap, hammer, campfire), then how to strike: once the campfire is lit a lone walker comes looking for whoever has not fought yet (`HORDES.visitor`), and the guide ends when it falls; one button skips it, and once completed or skipped it never comes back.

The lessons are in `config/tutorial.ts`, one per objective; the fight has none, and lasts as long as `HordeDirector.visitor`. `app/Tutorial.ts` keeps no script: every frame it works out the next click from the state of the game, so it also works for whoever does things their own way. It points only at what a click would really take. Controls get a name with `ui.mark`, and `ui/screens/Coach.ts` draws the hint. `node tools/playtest.mjs tutorial` plays by clicking only where the guide points.

## Saves

Three games, one per slot, chosen from the title. Whoever has none goes straight into the game, in the first slot. The game saves itself **at dawn**, at the start of a new game and at **dusk on the first day**, whose dawn is already past; if the horde is still going on at dawn, it saves as soon as it is beaten back, and with the dead at your heels at dusk, as soon as they are gone. Dying or going back to the title returns you to that point: the death screen says which day and hour it is, what killed you and how to do better (`text.death`, from the `by` of `playerDied`). Closing or reloading the page does not: the game is set aside every few seconds (`SAVE.suspendEvery`) and when the page is hidden, and resumes from where it was. `domain/systems/Checkpoint.ts` decides the moment, the slots are `SAVE.slots` in `config/balance.ts`.

## Language

Italian for those who speak Italian, English for everyone else, as CrazyGames requires. The player's language is the `locale` given by their SDK; if it is missing or makes no sense, `?lang=it` or `?lang=en` in the address, then the browser's language, and finally English (`infra/playerLocale.ts`). The button on the title and in the pause always wins, and the choice is saved. The texts are in `src/i18n/`: a new language is a file like `en.ts` plus an entry in `LANGUAGES`.

## Graphics

Three levels, `low`, `medium` and `high`, in `config/graphics.ts`: pixels drawn, smoothed edges, halo, shadows and number of real lamps. The interface is on its own canvas and always stays sharp. The button on the title and in the pause goes round them and starts from **automatic** (`app/GraphicsChoice.ts`):

- it begins at `high` and drops a level when the game stays below 45 frames per second for a few seconds (`app/AutoQuality.ts`);
- it never climbs back, so as not to swing, except when lowering turned out to be useless: a battery saver, for example, holds the browser at 30 frames whatever the level;
- the change does not stop the game: another number of lamps or shadows means other shaders, so `Stage.buildShaders` has them built in the background and `GameView` switches once they are ready. Until then nothing is measured;
- a single freeze is not slowness: the longest tenth of the frames does not count;
- it remembers the level it found. Going round to automatic again measures the computer afresh.

## CrazyGames

The game only knows the `Platform` interface (`infra/platform/`). `npm run dev` and `npm run build` use `LocalPlatform`: saves in the browser and no external server. The build for CrazyGames adds the script of their SDK to the page and uses `CrazyGamesPlatform`:

- **Saves** only in the Data Module, compressed (the limit is 1 MB in all): each key is read once, and changes are written at most every 30 seconds, plus once when the page is hidden.
- **Signals**: loading, start and stop of actual play (menus and pauses excluded), share of objectives reached, rare moments (`milestone` in `config/objectives.ts`).
- **Mute** requested by the site wins over the volume.
- If the SDK does not start, the game says so and does not begin: progress would be lost.
- **No ads**: the first launch (Basic) does not allow them.

```
npm run build:crazygames && node tools/crazygames.mjs --real   # SDK calls, language, saves, folder to upload
node tools/audit.mjs                                           # every screen at every required size, in both languages
node tools/covers/covers.mjs && node tools/covers/video.mjs    # covers and videos in marketing/ (needs ffmpeg)
```

`audit` and `covers` need `npm run dev` running. The texts for the submission form are in `marketing/submission.md`.

## GitHub Pages

Every push on `main` runs `npm run check` and, if it passes, publishes the normal build, without the CrazyGames SDK, at https://davvoz.github.io/lamiera/ (`.github/workflows/pages.yml`). It needs one setting in the repository, only once: Settings > Pages > Source > GitHub Actions.

## No stutter

Whatever is prepared the first time it is needed stops the game at that very moment. So everything is made ready behind the loading screen, which waits for it (`GameView.loaded`):

- **icons**: `view/catalogueIcons.ts` lists them, `IconForge` takes the pictures a few per frame and reads them back without waiting for the graphics card. Only assembled tools, which are too many combinations, get theirs when they show up;
- **shaders and bodies**: `GameView.rehearse` draws one frame, never seen, with everything that is hidden as well: rain, build grid, areas, every zombie. An object added to the scene from the start is included by itself, as long as it is in view or has `frustumCulled = false`; one created later is not, and needs a hidden sample (`Cables`). It is done again at every change of graphics level, which has shaders of its own;
- **interface**: the panels of the game are already drawn under the loading screen, because the browser too is slow the first time. The loading screen covers them in two halves: under a single sheet the browser would skip them;
- **audio**: opening the device stops the page for as long as the system takes, so `AudioEngine.prepare` does it while loading. The first gesture only sets it going.

Paths of the zombies (`FlowField`, `TileHeap`) are worked out several times a second during a chase: no temporary objects in there. `node tools/playtest.mjs scatti` checks that nothing new is prepared once the game has started.

With `npm run dev`, every pause longer than 40 ms ends up in `stalls.log`, with what the game was doing and who stopped it (`src/dev/stallLog.ts`, `src/dev/StallWitness.ts`): the game, something else on the page, the graphics card or the whole computer. It is not in the published game.

`npm run build:diagnosis` makes `dist-diagnosis`: the game as on CrazyGames, to be tried in their QA tool and never sent, which writes every such pause on the screen (`src/dev/stallPanel.ts`) with the same details.

## Architecture

Dependencies only point toward the domain. ESLint blocks imports in the opposite direction.

```
src/config/    data: items, recipes, parts, structures, zombies, balance, keys
src/domain/    pure rules, no graphics: they run and are tested on their own
  model/       player, zombies, structures, inventory, tools
  behaviors/   composable abilities of structures (light, generator, bed, turret, garden…)
  systems/     clock, weather, power, paths, combat, hordes, building, leisure…
  missions/    missions of the real day and week, shared by all the games
  World.ts     aggregate: advances in small steps (about 1/60 s at most) and emits events
src/view/      3D scene: reads the world and reacts to its events
  figures/     characters sculpted by code: clay, skeleton, gaits, clothes, crowd
src/ui/        interface on canvas, screens and minigames
src/audio/     synthesized effects and radio
src/i18n/      texts, one file per language
src/infra/     saves and settings behind their interfaces, player's language
  platform/    where the game runs: on its own or on CrazyGames
src/app/       Input, build mode, GameController that connects everything
src/dev/       tools for whoever develops, left out of the builds
```

## How to extend it

| To add | Touch |
| --- | --- |
| a structure | an entry in `config/structures.ts` (combining existing behaviors), the texts, a model in `view/assets/structureModels.ts` |
| a new ability | a `Behavior` class, its type in `config/types.ts`, its registration in `behaviors/registry.ts` |
| an item or a recipe | `config/items.ts`, the texts, a model in `view/assets/itemModels.ts` |
| something to dig up | the yields of `digdirt` and `diggrass` and the tables `dirt` and `meadow` in `config/nodes.ts`; a new terrain, in `DIGGING.sites` (`config/balance.ts`) |
| a weapon part | `config/gear.ts`, the texts, a model of the part: the combinations come by themselves |
| a zombie | `config/zombies.ts` (`spoils` for a special pile), its appearance in `HORDES.mix`, the texts, its body in `view/figures/` registered in `catalogue.ts`, its gait in `wardrobe.ts` |
| a variant of a zombie | a sculpting function in its file in `view/figures/` (`walkers.ts` for walkers): just add it to the list at the bottom |
| a marker symbol | `config/markers.ts`, the texts, its look in `MARKER_LOOK` (`ui/map/mapView.ts`) |
| a kind of horde | an entry in `config/hordes.ts` and the texts |
| an objective | an entry at the end of `config/objectives.ts` (saves hold a position in the list) and the texts |
| a daily or weekly mission | an entry in `config/missions.ts` (any domain event will do) and the texts |
| something in the crates | an entry in the pools of `CRATES` (`config/missions.ts`) |
| a prize | a structure with `prize: true`, its id in `PRIZES` (`config/missions.ts`), the texts and the model |
| a rank | an entry in `RANKS` (`config/missions.ts`) with its points and crate, and its name in the texts (`rank`) |
| a medal | an entry in `MEDALS` (`config/missions.ts`), the texts (`medal`) and its glyph in `ui/kit/insignia.ts` |
| a graphics level | `QUALITIES` and `GRAPHICS` in `config/graphics.ts`, its name in the texts (`quality`), its place in `MODES` (`app/GraphicsChoice.ts`) |
| a tutorial lesson | an entry in `LESSONS` (`config/tutorial.ts`), named after its objective |
| a building to explore | an ASCII map in `config/prefabs.ts` |
