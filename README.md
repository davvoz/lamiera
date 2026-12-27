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

A day lasts 10 minutes. From the second night on, every two days at 22:00 a horde arrives, larger each time. At dawn you already know which side it will come from and what kind it is; a working radio also reveals who is coming.

| Horde | From night | What changes |
| --- | --- | --- |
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
- **Build**: 72 structures on a grid, in layers (floor, walls and objects, roof). Dragging lays rows and areas.
- **Move, rotate, dismantle**: while building, click something you built and a menu opens next to it with everything you can do; if its tile also has a floor or a roof, you switch between them there. Moving is free, even far away, and keeps contents, damage and charge; not during a horde, and ruins can only be dismantled. Dismantling gives back part of the materials. A wall rotated by hand stops following its neighbours until it is rotated again or moved. You need the hammer. V, R and Del are optional shortcuts for what is under the cursor.
- **Dig**: with a shovel (or, more slowly, a pickaxe) choose the trench in the Defense tab and drag over dirt or grass, not asphalt or concrete. The character digs the marked tiles one after the other; going over them again clears the marks. Soil, sand, clay, stone and some iron ore come out. Digging costs energy.
- **Trenches**: they slow whoever crosses them. Point at one and click what to pour in: dirty water (rain fills them too) slows more and puts out whoever is burning; gasoline waits until you, a burning zombie or an incendiary shot sets it alight, and then the fire runs along the whole trench. Water and gasoline spread through joined trenches. A floor on top makes a bridge, for you and for the dead. A trench cannot be moved: it is filled in with soil.
- **Earth and concrete**: soil makes earthworks, sand makes sandbags and glass, clay makes bricks, ore makes scrap. The concrete mixer (30 W) turns sand, stone and dirty water into concrete, for the toughest wall.
- **Tow**: a cart follows you once hitched, and heavy materials you gather go straight into it. The fuller it is, the slower you walk. The button above the tools leaves it where it is; dodging lets go of it. What it carries counts for building and crafting.
- **Store**: with a crate or a locker open, a click passes items and tools from one side to the other. Each container holds six tools, which keep their wear.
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

## Tutorial

New players learn while playing: an animated mouse shows which button to press, on the real thing to click, first in the world and then in the menus. Four lessons (wood, scrap, hammer, campfire), plus how to strike the first zombie; one button skips it, and once completed or skipped it never comes back.

The lessons are in `config/tutorial.ts`, one per objective. `app/Tutorial.ts` keeps no script: every frame it works out the next click from the state of the game, so it also works for whoever does things their own way. It points only at what a click would really take. Controls get a name with `ui.mark`, and `ui/screens/Coach.ts` draws the hint. `node tools/playtest.mjs tutorial` plays by clicking only where the guide points.

## Saves

Three games, one per slot, chosen from the title. Whoever has none goes straight into the game, in the first slot. The game saves itself **at dawn**, and at the start of a new game; if the horde is still going on at dawn, it saves as soon as it is beaten back. Dying or going back to the title returns you to that point. Closing or reloading the page does not: the game is set aside every few seconds (`SAVE.suspendEvery`) and when the page is hidden, and resumes from where it was. `domain/systems/Checkpoint.ts` decides the moment, the slots are `SAVE.slots` in `config/balance.ts`.

## Language

Italian for those who speak Italian, English for everyone else, as CrazyGames requires. The player's language is the `locale` given by their SDK; if it is missing or makes no sense, `?lang=it` or `?lang=en` in the address, then the browser's language, and finally English (`infra/playerLocale.ts`). The button on the title and in the pause always wins, and the choice is saved. The texts are in `src/i18n/`: a new language is a file like `en.ts` plus an entry in `LANGUAGES`.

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

## Architecture

Dependencies only point toward the domain. ESLint blocks imports in the opposite direction.

```
src/config/    data: items, recipes, parts, structures, zombies, balance, keys
src/domain/    pure rules, no graphics: they run and are tested on their own
  model/       player, zombies, structures, inventory, tools
  behaviors/   composable abilities of structures (light, generator, bed, turret, garden…)
  systems/     clock, weather, power, paths, combat, hordes, building, leisure…
  World.ts     aggregate: advances in small steps (about 1/60 s at most) and emits events
src/view/      3D scene: reads the world and reacts to its events
  figures/     characters sculpted by code: clay, skeleton, gaits, clothes, crowd
src/ui/        interface on canvas, screens and minigames
src/audio/     synthesized effects and radio
src/i18n/      texts, one file per language
src/infra/     saves and settings behind their interfaces, player's language
  platform/    where the game runs: on its own or on CrazyGames
src/app/       Input, build mode, GameController that connects everything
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
| a tutorial lesson | an entry in `LESSONS` (`config/tutorial.ts`), named after its objective |
| a building to explore | an ASCII map in `config/prefabs.ts` |
