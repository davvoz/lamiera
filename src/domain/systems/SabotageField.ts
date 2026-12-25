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

/** Porta i sabotatori verso generatori in moto e luci accese. Spegnerli li nasconde. */
export class SabotageField {
  readonly field = new FlowField(WORLD.size);
  private targets: Structure[] = [];

  refresh(world: World): void {
    this.targets = world.zombies.some(hunts) ? [...world.structures.values()].filter((s) => !s.wild && this.attracts(s)) : [];
    if (this.targets.length > 0) this.field.compute(world, this.targets.flatMap(tiles));
  }

  /** Senza bersagli il sabotatore è uno zombie come gli altri. */
  guides(z: Zombie): boolean { return this.targets.length > 0 && hunts(z); }

  /** Il bersaglio già a portata di mano. */
  reach(z: Zombie): Structure | null {
    if (!hunts(z)) return null;
    return this.targets.find((s) => s.hp > 0 && distToRect(z, s.rect) < z.def.radius + 0.35) ?? null;
  }

  private attracts(s: Structure): boolean {
    const generator = s.find(GeneratorBehavior);
    return generator ? generator.running : s.active && s.find(LightBehavior) !== undefined;
  }
}
