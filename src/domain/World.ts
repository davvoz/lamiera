import { HORDES, MORALE, WORLD } from '../config/balance';
import type { Layer } from '../config/types';
import { ZOMBIES } from '../config/zombies';
import { PitBehavior } from './behaviors/pit';
import { EventBus } from './core/EventBus';
import { Grid } from './core/Grid';
import { dist, distToRect, type Point } from './core/math';
import { Rng } from './core/Rng';
import type { GameEvents } from './events';
import { Stock } from './model/Inventory';
import { Player } from './model/Player';
import { ResourceNode } from './model/ResourceNode';
import { Structure } from './model/Structure';
import type { Zombie } from './model/Zombie';
import { Building } from './systems/Building';
import { Cartography } from './systems/Cartography';
import { Checkpoint } from './systems/Checkpoint';
import { Clock } from './systems/Clock';
import { Combat } from './systems/Combat';
import { Crafting } from './systems/Crafting';
import { Digging } from './systems/Digging';
import { HordeDirector } from './systems/HordeDirector';
import { InteractionFinder } from './systems/Interaction';
import { Leisure } from './systems/Leisure';
import { Maintenance } from './systems/Maintenance';
import { NightLog } from './systems/NightLog';
import { Noise } from './systems/Noise';
import { Objectives } from './systems/Objectives';
import { Orders } from './systems/Orders';
import { PlayerMotion } from './systems/PlayerMotion';
import { PowerGrid } from './systems/PowerGrid';
import { scatterAtDawn } from './systems/scavenge';
import { Survival } from './systems/Survival';
import { Towing } from './systems/Towing';
import { Weather } from './systems/Weather';
import { ZombieAI } from './systems/ZombieAI';

export type Ground = 'dirt' | 'grass' | 'asphalt' | 'concrete';

/** State of the world and meeting point of the systems. Knows nothing about graphics. */
export class World {
  readonly events = new EventBus<GameEvents>();
  readonly rng: Rng;
  readonly ground = new Grid<Ground>(WORLD.size);
  readonly body = new Grid<Structure>(WORLD.size);
  readonly floor = new Grid<Structure>(WORLD.size);
  readonly roof = new Grid<Structure>(WORLD.size);
  readonly nodeGrid = new Grid<ResourceNode>(WORLD.size);
  readonly structures = new Map<number, Structure>();
  readonly nodes = new Map<number, ResourceNode>();
  zombies: Zombie[] = [];
  /** The supply crates already opened in this game: going back to the checkpoint also gives back those opened after it. */
  deliveries: number[] = [];
  readonly player = new Player();
  readonly clock = new Clock();
  readonly weather = new Weather();
  readonly noise = new Noise();
  readonly power = new PowerGrid();
  readonly motion = new PlayerMotion();
  readonly combat = new Combat(this);
  readonly ai = new ZombieAI();
  readonly horde = new HordeDirector();
  readonly survival = new Survival();
  readonly leisure = new Leisure(this);
  readonly crafting = new Crafting(this);
  readonly building = new Building(this);
  readonly digging = new Digging(this);
  readonly towing = new Towing(this);
  readonly maintenance = new Maintenance(this);
  readonly cartography = new Cartography(this);
  readonly interaction = new InteractionFinder(this);
  readonly objectives = new Objectives(this);
  readonly orders = new Orders(this);
  readonly night = new NightLog(this);
  readonly checkpoint: Checkpoint;
  private ids = 0;

  constructor(readonly seed: number) {
    this.rng = new Rng(seed);
    this.events.on('dawn', () => { scatterAtDawn(this); this.horde.populate(this); this.horde.prepare(this); });
    this.events.on('dusk', () => this.horde.nightfall(this));
    this.events.on('objective', ({ id }) => { if (id === HORDES.visitor.after) this.horde.visit(this); });
    this.events.on('hordeEnd', () => this.player.change('morale', MORALE.hordeSurvived));
    // Last of all: the world is saved once the others have already reacted to dawn.
    this.checkpoint = new Checkpoint(this);
  }

  nextId(): number { this.ids += 1; return this.ids; }

  /** One simulation step. Order matters: intentions, world, consequences. */
  step(dt: number): void {
    this.clock.update(this, dt);
    this.weather.update(this, dt);
    this.orders.update(dt);
    this.motion.update(this, dt);
    this.towing.update();
    this.updateTask(dt);
    this.interaction.update();
    this.combat.update(this, dt);
    this.ai.update(this, dt);
    this.horde.update(this, dt);
    this.checkpoint.update();
    this.power.update(this, dt);
    this.structures.forEach((s) => s.behaviors.forEach((b) => b.tick(this, dt)));
    this.crafting.update(dt);
    this.survival.update(this, dt);
    this.noise.update(dt);
  }

  private updateTask(dt: number): void {
    const { task } = this.player;
    if (!task) return;
    task.elapsed += dt;
    task.tick?.(dt);
    if (task.elapsed < task.total) return;
    this.player.task = null;
    task.done();
  }
  cancelTask(): void { this.player.task = null; }

  layer(id: Layer): Grid<Structure> { return { floor: this.floor, body: this.body, roof: this.roof }[id]; }

  addStructure(defId: string, x: number, y: number, rot: number, wild = false): Structure {
    const s = new Structure(this.nextId(), defId, x, y, rot, wild);
    this.structures.set(s.id, s);
    this.layer(s.def.layer).fill(s.rect, s);
    this.power.invalidate();
    return s;
  }
  removeStructure(s: Structure, destroyed: boolean): void {
    if (!this.structures.delete(s.id)) return;
    this.layer(s.def.layer).fill(s.rect, null);
    this.power.invalidate();
    this.events.emit('structureRemoved', { structure: s, destroyed });
  }
  /** Moves or rotates a structure; contents, damage and state are kept. */
  relocateStructure(s: Structure, x: number, y: number, rot: number, turned = false): void {
    const grid = this.layer(s.def.layer);
    const from = { x: s.x, y: s.y };
    grid.fill(s.rect, null);
    s.settle(x, y, rot, turned);
    grid.fill(s.rect, s);
    // If the center stays where it was, the power grid stays as it is too.
    if (s.x !== from.x || s.y !== from.y) this.power.invalidate();
    this.events.emit('structureMoved', { structure: s });
  }
  /** Takes a structure off the grid as it is, to carry it around; `attach` puts it back. */
  detach(s: Structure): void {
    this.structures.delete(s.id);
    this.layer(s.def.layer).fill(s.rect, null);
    this.power.invalidate();
  }
  attach(s: Structure, x: number, y: number, rot: number): void {
    s.settle(x, y, rot, false);
    this.structures.set(s.id, s);
    this.layer(s.def.layer).fill(s.rect, s);
    this.power.invalidate();
  }
  /** A hole cannot be broken. */
  damageStructure(s: Structure, amount: number): void {
    if (s.def.dug) return;
    const dealt = Math.min(amount, Math.max(0, s.hp));
    s.hp -= amount;
    this.events.emit('structureHit', { structure: s, amount: dealt });
    if (s.hp <= 0) this.removeStructure(s, true);
  }
  toggle(s: Structure): void {
    s.on = !s.on;
    this.events.emit('toggled', { structure: s });
  }

  addNode(defId: string, x: number, y: number, rot = 0): ResourceNode {
    const node = new ResourceNode(this.nextId(), defId, x, y, rot);
    this.nodes.set(node.id, node);
    this.nodeGrid.fill(node.rect, node);
    this.events.emit('nodeAdded', { node });
    return node;
  }
  removeNode(node: ResourceNode): void {
    if (!this.nodes.delete(node.id)) return;
    this.nodeGrid.fill(node.rect, null);
    this.events.emit('nodeRemoved', { node });
  }

  give(id: string, qty: number, at: Point): void {
    if (qty <= 0) return;
    this.player.bag.add(id, qty - this.towing.stow(id, qty));
    this.events.emit('gain', { id, qty, x: at.x, y: at.y });
  }

  /** What the player can use at once: the bag and the cart in tow. */
  get atHand(): Stock {
    const { load } = this.towing;
    return new Stock(load ? [this.player.bag, load] : [this.player.bag]);
  }

  private outside(x: number, y: number): boolean { return x < 1 || y < 1 || x >= WORLD.size - 1 || y >= WORLD.size - 1; }
  blocksZombie(x: number, y: number): boolean {
    return this.outside(x, y) || this.nodeGrid.get(x, y)?.def.solid === true || this.body.get(x, y)?.solid === true;
  }
  /** Doors open by themselves in front of the player. */
  blocksPlayer(x: number, y: number): boolean {
    const isDoor = this.body.get(x, y)?.def.behaviors?.some((b) => b.kind === 'door') === true;
    return !isDoor && this.blocksZombie(x, y);
  }
  slowsPlayer(x: number, y: number): boolean { return this.body.get(x, y)?.defId === 'barbedwire' || this.pitAt(x, y) !== null; }
  /** The trench you would end up in on this tile: with a floor on top, you walk over it. */
  pitAt(x: number, y: number): PitBehavior | null {
    const s = this.body.get(x, y);
    return s?.def.dug && !this.floor.get(x, y) ? s.find(PitBehavior) ?? null : null;
  }
  stopsShots(x: number, y: number): boolean {
    const s = this.body.get(x, y);
    return this.outside(x, y) || this.nodeGrid.get(x, y)?.def.solid === true || (s?.solid === true && !s.def.low);
  }
  /** The structure barring a zombie's way, if any. */
  obstacle(x: number, y: number): Structure | null {
    const s = this.body.get(x, y);
    return s?.solid ? s : null;
  }
  roofed(p: Point): boolean { return this.roof.get(Math.floor(p.x), Math.floor(p.y)) !== null; }

  zombiesNear(p: Point, radius: number): Zombie[] { return this.ai.near(p, radius); }
  nodesNear(p: Point, radius: number): ResourceNode[] { return this.around(this.nodeGrid, p, radius); }
  structuresNear(p: Point, radius: number): Structure[] { return this.around(this.body, p, radius); }
  private around<T extends { rect: { x: number; y: number; w: number; h: number } }>(grid: Grid<T>, p: Point, radius: number): T[] {
    const found = new Set<T>();
    for (let y = Math.floor(p.y - radius); y <= p.y + radius; y++) {
      for (let x = Math.floor(p.x - radius); x <= p.x + radius; x++) {
        const item = grid.get(x, y);
        if (item && distToRect(p, item.rect) <= radius) found.add(item);
      }
    }
    return [...found];
  }
  threatNear(): boolean { return this.horde.active || this.zombies.some((z) => z.mode === 'chase' && dist(z, this.player) < 14); }

  checkDeath(by = 'wounds'): void {
    if (this.player.vitals.health > 0 || !this.player.alive) return;
    this.player.alive = false;
    this.player.task = null;
    this.events.emit('playerDied', { by, exposed: this.horde.active && by in ZOMBIES && !this.night.sheltered });
  }
}
