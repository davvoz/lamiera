import { POWER } from '../../config/balance';
import { BatteryBehavior, GeneratorBehavior, PoleBehavior } from '../behaviors/energy';
import { dist } from '../core/math';
import type { Structure } from '../model/Structure';
import type { World } from '../World';

export interface PowerNet { nodes: Structure[]; consumers: Structure[]; produced: number; wanted: number }

/** Reti elettriche automatiche: chi è vicino si collega, i pali allungano la portata. */
export class PowerGrid {
  nets: PowerNet[] = [];
  /** Cavi da disegnare. */
  links: [Structure, Structure][] = [];
  version = 0;
  private dirty = true;
  private timer = 0;

  invalidate(): void { this.dirty = true; }

  update(world: World, dt: number): void {
    if (this.dirty) this.rebuild(world);
    this.timer += dt;
    if (this.timer < POWER.tick) return;
    this.nets.forEach((net) => this.supply(world, net, this.timer));
    this.timer = 0;
  }

  netOf(structure: Structure): PowerNet | undefined {
    return this.nets.find((net) => net.nodes.includes(structure) || net.consumers.includes(structure));
  }

  private rebuild(world: World): void {
    this.dirty = false;
    this.links = [];
    const all = [...world.structures.values()];
    const isNode = (s: Structure): boolean => [GeneratorBehavior, BatteryBehavior, PoleBehavior].some((type) => s.find<GeneratorBehavior | BatteryBehavior | PoleBehavior>(type) !== undefined);
    const pending = new Set(all.filter(isNode));
    this.nets = [];
    for (const start of pending) this.nets.push(this.grow(start, pending));
    all.filter((s) => s.def.watts !== undefined).forEach((s) => this.attach(s));
    this.version += 1;
  }

  private grow(start: Structure, pending: Set<Structure>): PowerNet {
    const nodes = [start];
    pending.delete(start);
    for (const node of nodes) {
      const near = [...pending].filter((other) => dist(node, other) <= POWER.link);
      near.forEach((other) => {
        pending.delete(other);
        nodes.push(other);
        this.links.push([node, other]);
      });
    }
    return { nodes, consumers: [], produced: 0, wanted: 0 };
  }

  private attach(consumer: Structure): void {
    let best: { net: PowerNet; node: Structure } | null = null;
    let nearest: number = POWER.attach;
    for (const net of this.nets) {
      for (const node of net.nodes) {
        const d = dist(node, consumer);
        if (d <= nearest) { nearest = d; best = { net, node }; }
      }
    }
    consumer.powered = false;
    if (!best) return;
    best.net.consumers.push(consumer);
    this.links.push([best.node, consumer]);
  }

  /** Prima le difese, poi il resto: con poca corrente si spengono i comfort. */
  private supply(world: World, net: PowerNet, dt: number): void {
    net.produced = net.nodes.reduce((sum, s) => sum + (s.find(GeneratorBehavior)?.output(world) ?? 0), 0);
    const batteries = net.nodes.map((s) => s.find(BatteryBehavior)).filter((b): b is BatteryBehavior => b !== undefined);
    const stored = batteries.reduce((sum, b) => sum + b.charge, 0);
    const wanted = net.consumers.filter((s) => s.on).sort((a, b) => Number(b.def.cat === 'defense') - Number(a.def.cat === 'defense'));
    let budget = net.produced + stored / dt;
    let used = 0;
    net.wanted = 0;
    wanted.forEach((s) => {
      const watts = s.def.watts ?? 0;
      net.wanted += watts;
      s.powered = watts <= budget + 1e-6;
      if (s.powered) { budget -= watts; used += watts; }
    });
    net.consumers.filter((s) => !s.on).forEach((s) => { s.powered = net.produced > 0 || stored > 0; });
    this.balance(batteries, (net.produced - used) * dt);
  }

  private balance(batteries: BatteryBehavior[], energy: number): void {
    let left = energy;
    for (const battery of batteries) {
      const next = Math.min(battery.config.capacity, Math.max(0, battery.charge + left));
      left -= next - battery.charge;
      battery.charge = next;
    }
  }
}
