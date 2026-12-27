import { BurnerBehavior, GeneratorBehavior } from '../domain/behaviors/energy';
import { PitBehavior } from '../domain/behaviors/pit';
import { AuraBehavior } from '../domain/behaviors/utility';
import { dist, type Point } from '../domain/core/math';
import type { World } from '../domain/World';
import type { AudioEngine } from './AudioEngine';
import { RadioMusic, Strummer } from './RadioMusic';

const HEARING = 20;

/** Gives a voice to the events of the world, fading with distance. */
export class SoundDirector {
  private readonly radio: RadioMusic;
  private readonly strummer: Strummer;
  private world!: World;
  private groan = 3;
  constructor(private readonly audio: AudioEngine) {
    this.radio = new RadioMusic(audio);
    this.strummer = new Strummer(audio);
  }

  private near(p: Point): number { return Math.max(0, 1 - dist(p, this.world.player) / HEARING) ** 1.5; }

  bind(world: World): void {
    this.world = world;
    const { events } = world;
    const at = (id: string, gain = 1) => (p: Point): void => this.audio.play(id, gain * this.near(p));
    events.on('impact', (e) => { if (e.kind !== 'flesh') this.audio.play(e.kind, this.near(e)); });
    events.on('zombieHit', ({ zombie }) => at('flesh')(zombie));
    events.on('zombieAttack', ({ zombie }) => at('snarl', 0.8)(zombie));
    events.on('zombieDied', ({ zombie }) => at('groan', 1.2)(zombie));
    events.on('zombieScream', ({ zombie }) => at('scream', 1.6)(zombie));
    events.on('swing', () => this.audio.play('swing'));
    events.on('shot', (e) => this.audio.play(e.core, this.near(e)));
    events.on('explosion', at('explosion'));
    events.on('footstep', () => this.audio.play('step'));
    events.on('dodge', () => this.audio.play('dodge'));
    events.on('dryFire', () => this.audio.play('dry'));
    events.on('gain', () => this.audio.play('gain'));
    events.on('crafted', () => this.audio.play('craft'));
    events.on('assembled', () => this.audio.play('done'));
    events.on('objective', () => this.audio.play('done'));
    events.on('activityDone', () => this.audio.play('done', 0.7));
    events.on('placed', () => this.audio.play('place'));
    events.on('structureMoved', () => this.audio.play('place', 0.7));
    events.on('marked', () => this.audio.play('place', 0.5));
    events.on('repaired', () => this.audio.play('metal'));
    events.on('mended', () => { this.audio.play('metal'); this.audio.play('done', 0.7); });
    events.on('gearBroken', () => this.audio.play('break'));
    events.on('structureHit', ({ structure }) => this.audio.play(structure.def.cost.wood ? 'wood' : 'metal', this.near(structure) * 0.8, 0.7));
    events.on('structureRemoved', ({ structure }) => at('break')(structure));
    events.on('nodeRemoved', ({ node }) => { if (!node.def.pick) at('break', 0.7)(node); });
    events.on('ignited', at('whoosh'));
    events.on('poured', at('splash'));
    events.on('hitched', () => this.audio.play('door'));
    events.on('unhitched', () => this.audio.play('place', 0.7));
    events.on('doorMoved', ({ structure }) => at('door')(structure));
    events.on('playerHurt', () => this.audio.play('hurt'));
    events.on('consumed', () => this.audio.play('eat'));
    events.on('hordeIntel', () => this.audio.play('done', 0.6));
    events.on('hordeStart', () => this.audio.play('siren'));
  }

  update(dt: number, quiet: boolean): void {
    const { world, audio } = this;
    const loudest = (test: (s: (typeof all)[number]) => boolean): number => all.reduce((max, s) => (test(s) ? Math.max(max, this.near(s)) : max), 0);
    const all = [...world.structures.values()].filter((s) => s.def.behaviors);
    const on = quiet ? 0 : 1;
    audio.setLoop('wind', (0.35 + world.weather.wind * 0.8) * (world.survival.shelter.enclosed ? 0.4 : 1));
    audio.setLoop('rain', world.weather.state === 'rain' ? 1 : 0);
    audio.setLoop('engine', on * loudest((s) => s.find(GeneratorBehavior)?.config.source === 'fuel' && s.find(GeneratorBehavior)?.running === true));
    audio.setLoop('fire', on * loudest((s) => (s.has(BurnerBehavior) || s.has(PitBehavior)) && s.active));
    audio.setLoop('dread', world.horde.active ? on : 0);
    this.radio.update(on * loudest((s) => s.defId === 'radio' && s.active && s.has(AuraBehavior)));
    this.strummer.update(world.player.task?.id === 'guitar', dt);
    this.groan -= dt * (world.zombies.length > 12 ? 3 : 1);
    if (this.groan > 0 || quiet) return;
    this.groan = 2.5 + Math.random() * 4;
    const voice = world.zombies[Math.floor(Math.random() * world.zombies.length)];
    if (voice) audio.play('groan', this.near(voice) * 0.8, 0.8 + Math.random() * 0.5);
  }
}
