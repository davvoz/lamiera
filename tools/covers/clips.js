// Runs inside the page: the clips of the preview video. The character really plays, through the same orders the mouse gives; the view is the one of the game, only closer.
import { ActivityBehavior } from '/src/domain/behaviors/utility.ts';
import { frameAs, leanTo, play, takeOver } from './recorder.js';
import { build } from './scenes.js';

const { game, view } = window.lamiera;
takeOver();
const FRAME = 1 / 30;
const row = (id, from, to, y, rot = 0) => Array.from({ length: to - from + 1 }, (_, i) => [id, from + i, y, rot]);
const column = (id, x, from, to, rot = 0) => Array.from({ length: to - from + 1 }, (_, i) => [id, x, from + i, rot]);

const SHELTER = [
  ...[-3, -2, -1, 0, 1].flatMap((y) => row('woodfloor', -4, 4, y)),
  ...row('scrapwall', -5, 5, -4), ...column('scrapwall', -5, -3, 1), ...column('scrapwall', 5, -3, 1),
  ...row('scrapwall', -5, -1, 2), ['wooddoor', 0, 2], ...row('scrapwall', 1, 5, 2),
];
const HOME = [['couch', -4, -3], ['guitar', -1, -3], ['bookshelf', 1, -3], ['arcade', 3, -3], ['campfire', 0, 0], ['lamp', -2, -3], ['pottedplant', 4, 1], ['bed', -4, -1], ['batterybank', 7, -2], ['pole', 6, 0], ['generator', 7, 1], ...row('stringlights', -4, 4, 3), ['neon', 2, 3], ['firebarrel', -6, 3]];
/** The line to hold, to the north of the character. In the middle it is low, to shoot over it. */
const GUNS = [['turret', -4, -2], ['turret', 4, -2], ['ballista', -2, -2], ['firebarrel', 2, -2], ['firebarrel', -6, -2], ['batterybank', 6, 1], ['generator', -5, 2], ['pole', 3, 1], ['spotlight', 6, -2]];
const DEFENCES = [...row('spikes', -9, 9, -5), ...row('scrapwall', -9, -3, -3), ...row('railing', -2, 2, -3), ...row('scrapwall', 3, 9, -3), ...GUNS];
const horde = (count, from) => Array.from({ length: count }, (_, i) => [['walker', 'walker', 'runner', 'walker', 'brute', 'walker', 'bloated'][i % 7], -6.5 + ((i * 2.63) % 13), from - (i % 6) * 1.2 - ((i * 0.37) % 1)]);

/** Aims at the closest of the dead and keeps firing. */
function fight() {
  const { player, zombies } = game.world;
  const [foe] = zombies.map((z) => ({ x: z.x - player.x, y: z.y - player.y, d: Math.hypot(z.x - player.x, z.y - player.y) })).sort((a, b) => a.d - b.d);
  player.vitals.health = 95;
  return foe && foe.d < 11 ? { aim: [foe.x, foe.y], fire: true } : { aim: [0, -6] };
}

/** `lead`: seconds played unseen. `each(n)`: what happens at frame n; it may say where to aim. */
const CLIPS = {
  gather: {
    zoom: 11, lead: 0.4, scene: { hour: 9.5, at: [56.5, 53.5], gear: ['axe', 'bat', 'none'] },
    begin() {
      const { nodes, player, orders } = game.world;
      const tree = [...nodes.values()].filter((n) => n.defId === 'tree').sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0];
      orders.use(tree);
    },
  },
  raise: {
    zoom: 16, lead: 0.3, scene: { equipped: 0, hour: 11, at: [56.5, 56.5], clear: 11, things: [] },
    each(n) {
      const { world } = game;
      const { x, y } = this.centre ??= { x: Math.floor(world.player.x), y: Math.floor(world.player.y) };
      SHELTER.slice(n, n + 1).forEach(([id, dx, dy, rot = 0]) => world.events.emit('placed', { id, structure: world.addStructure(id, x + dx, y + dy, rot) }));
    },
  },
  evening: {
    zoom: 12, lead: 1, scene: { hour: 20.6, at: [56.5, 56.5], clear: 11, things: [...SHELTER, ...HOME] },
    begin() { const guitar = [...game.world.structures.values()].find((s) => s.defId === 'guitar'); game.world.leisure.start(guitar.find(ActivityBehavior)); },
  },
  horde: { zoom: 16, lean: -4, lead: 0.6, scene: { hour: 23, day: 10, at: [56.5, 56.5], clear: 16, things: DEFENCES, foes: horde(38, -7.5) }, each: fight },
  colossus: { zoom: 14, lean: -3.2, lead: 1, scene: { hour: 23.5, day: 12, at: [56.5, 56.5], clear: 16, things: GUNS.slice(2), foes: [['colossus', 0.5, -7.5], ...horde(20, -7)] }, each: fight },
};

let clip = null;
let count = 0;
export function start(name, width, height) {
  clip = CLIPS[name];
  count = 0;
  build(clip.scene);
  frameAs(null, width, height, 1);
  const tall = height > width;
  const upright = tall ? 1.05 : 1;
  // A wide image has less room above and below the character.
  const lean = (clip.lean ?? 0) * (tall ? 1 : 0.68);
  leanTo([0, lean]);
  Object.assign(view.rig, { zoom: clip.zoom * upright, zoomGoal: clip.zoom * upright });
  const { player } = game.world;
  view.rig.jump({ x: player.x, y: player.y + lean });
  clip.begin?.();
  for (let i = 0; i < clip.lead / FRAME; i++) play(FRAME, clip.each === fight ? fight() : {});
}
export function step() {
  const action = clip.each?.(count) ?? {};
  count += 1;
  play(FRAME, action);
}
