// Runs inside the page: the scenes of covers and videos, built directly in the domain.
import { STRUCTURES } from '/src/config/structures.ts';
import { ITEMS } from '/src/config/items.ts';
import { Gear } from '/src/domain/model/Gear.ts';
import { Zombie } from '/src/domain/model/Zombie.ts';
import { WorldGenerator } from '/src/domain/WorldGenerator.ts';

const { game, view } = window.lamiera;
const SEED = 12;

/** Keeps a foe where it is, whatever it would like to do. */
function hold(world, zombie, pose) {
  const [{ x, y }, step] = [{ ...zombie }, world.step.bind(world)];
  world.step = (...args) => { step(...args); Object.assign(zombie, { x, y, vx: 0, vy: 0, attack: 0, ...pose }); };
}

/** `clear`: no trees or ruins within this distance; `bare`: no grass either; `peaceful`: nobody gets hurt, because a wounded body flashes white. `things` and `foes` are placed relative to the character: x to the east, y to the south. A thing may end with the state of its first ability, a foe with the pose it must hold. */
export function build({ hour, day = 8, at, clear = 0, bare = 0, peaceful = false, things = [], foes = [], active = true, gear = ['scattergun', 'padded', 'drum'], torch = false, equipped = 1 }) {
  const world = new WorldGenerator(SEED).generate();
  world.clock.hours = (day - 1) * 24 + hour;
  world.weather.state = 'clear';
  world.weather.until = 999;
  const { player } = world;
  [player.x, player.y] = at;
  const near = (o) => Math.hypot(o.x - at[0], o.y - at[1]) < clear;
  [...world.nodes.values()].filter(near).forEach((n) => world.removeNode(n));
  [...world.structures.values()].filter(near).forEach((s) => world.removeStructure(s, false));
  world.zombies.length = 0;
  if (peaceful) Object.assign(world.combat, { hurtPlayer: () => undefined, hurtZombie: () => undefined });
  things.forEach(([id, x, y, rot = 0, state]) => {
    if (!STRUCTURES[id]) throw new Error(id);
    const placed = world.addStructure(id, Math.floor(at[0] + x), Math.floor(at[1] + y), rot);
    if (state) Object.assign(placed.behaviors[0], state);
  });
  world.structures.forEach((s) => s.behaviors.forEach((b) => { if ('left' in b) b.left = 900; if ('ammo' in b) b.ammo = 200; if ('charge' in b) b.charge = 9000; if ('growth' in b) { b.growth = 0.9; b.water = 1; } }));
  player.gears.push(new Gear('melee', ['hammer', 'stick', 'none']), new Gear(['sawblade', 'axe', 'machete', 'spikes'].includes(gear[0]) ? 'melee' : 'ranged', gear, 0));
  player.equipped = equipped;
  Object.keys(ITEMS).forEach((id) => player.bag.add(id, 2));
  ['shell', 'bolt', 'nails', 'wood', 'scrap'].forEach((id) => player.bag.add(id, 40));
  foes.forEach(([kind, x, y, pose], i) => {
    const zombie = new Zombie(world.nextId(), kind, at[0] + x, at[1] + y, active, (0.31 + i * 0.137) % 1);
    world.zombies.push(zombie);
    if (pose) hold(world, zombie, pose);
  });
  world.horde.active = active && foes.length > 0;
  player.torch = torch;
  // The camera shows the hands of a rested character.
  Object.keys(player.vitals).forEach((id) => { player.vitals[id] = 95; });
  // The guide for new players has no place in the images.
  game.skipTutorial();
  game.adopt(world);
  const { decor } = view.nodes;
  decor.splice(0, decor.length, ...decor.filter((d) => d.tall || Math.hypot(d.x - at[0], d.z - at[1]) >= bare));
  game.startPlaying();
}
