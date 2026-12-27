import { WORLD } from '../../config/balance';
import { GeneratorBehavior } from '../behaviors/energy';
import { LightBehavior } from '../behaviors/utility';
import { distToRect, type Point } from '../core/math';
import type { Structure } from '../model/Structure';
import type { Zombie } from '../model/Zombie';
import type { World } from '../World';
import { FlowField } from './FlowField';

const hunts = (z: Zombie): boolean => z.horde && z.def.saboteur === true;
const tiles = ({ rect }: Structure): Point[] => Array.from({ length: rect.w * rect.h }, (_, i) => ({ x: rect.x + (i % rect.w), y: rect.y + Math.floor(i / rect.w) }));

/** Leads saboteurs to running generators and lights. Switching them off hides them. */
export class SabotageField {
  readonly field = new FlowField(WORLD.size);
  private targets: Structure[] = [];

  refresh(world: World): void {
    this.targets = world.zombies.some(hunts) ? [...world.structures.values()].filter((s) => !s.wild && this.attracts(s)) : [];
    if (this.targets.length > 0) this.field.compute(world, this.targets.flatMap(tiles));
  }

  /** Without targets, or with none it can get to, the saboteur is a zombie like the others. */
  guides(z: Zombie): boolean { return this.targets.length > 0 && hunts(z) && this.field.reaches(z); }

  /** The target already within reach. */
  reach(z: Zombie): Structure | null {
    if (!hunts(z)) return null;
    return this.targets.find((s) => s.hp > 0 && distToRect(z, s.rect) < z.def.radius + 0.35) ?? null;
  }

  private attracts(s: Structure): boolean {
    // Flames in a trench are not a lamp to put out.
    if (s.def.dug) return false;
    const generator = s.find(GeneratorBehavior);
    return generator ? generator.running : s.active && s.has(LightBehavior);
  }
}
