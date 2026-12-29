import type { Surface, Triple } from '../core/ModelBuilder';
import { arm, bareFoot, bloody, boot, claw, type Flesh, folds, leg, limb, most, neck, rot, type Side, SIDES, sole, tattered, trunk, wrist } from './anatomy';
import { type Build, hipHeight } from './rig';
import { type Field, noise, ramp } from './sdf';
import type { Dye, Sculptor } from './Sculptor';
import { T } from './tones';

const HALF = Math.PI / 2;
/** Useful heights in the sculpting pose. */
export const levels = (b: Build): { hips: number; chest: number; mouth: number } => {
  const hips = hipHeight(b);
  return { hips, chest: hips + b.waist + b.trunk + 0.12, mouth: hips + b.waist + b.trunk + b.neck + 0.02 };
};
export const mouthBlood = (b: Build, strength = 1): Field => bloody([0, levels(b).mouth, 0.09], 0.14, strength);
export const chestBlood = (b: Build, x = 0, radius = 0.2, strength = 0.75): Field => bloody([x, levels(b).chest, 0.1], radius, strength);
/** Hands and forearms of someone who has already eaten. */
export const redHands = (b: Build): Field => (x, y, z) => ramp(b.shoulder + 0.2, b.shoulder + 0.42, Math.abs(x)) * (0.55 + 0.45 * noise(x * 9, y * 9, z * 9));

export interface Body extends Flesh { readonly build: Build; readonly gore?: Field; readonly claws?: number; readonly neck?: number }

/** The flesh under the clothes: what stays covered is not even drawn. */
export function nakedBody(s: Sculptor, { build, limbs, chest, belly, gore, claws = 1.1, neck: collar = 0.052 }: Body): void {
  const blood = most(gore ?? mouthBlood(build), redHands(build));
  s.layer(T.flesh, { cell: 0.0265, blend: 0.032, dye: 'skin', relief: rot(0.003), gore: blood, soft: 0.03 }, (c) => {
    trunk(c, { limbs, chest, belly });
    neck(c, build, collar);
    for (const side of SIDES) { arm(c, side, build, limbs); leg(c, side, build, limbs); }
  });
  s.layer(T.flesh, { cell: 0.013, blend: 0.012, dye: 'skin', relief: rot(0.0015), gore: blood, soft: 0.015 }, (c) => { for (const side of SIDES) { wrist(c, side, build, limbs); claw(c, side, claws); } });
}

export interface Top { readonly surface?: Surface; readonly dye?: Dye; readonly hem?: number; readonly jag?: number; readonly holes?: number; /** How much arm each sleeve covers, from 0 to 2 (2 = down to the wrist). */ readonly sleeves?: readonly [number, number]; readonly loose?: number; readonly gore?: Field; readonly open?: number }

function sleeve(b: Build, covers: number, x: number, y: number, z: number): number {
  const out = Math.abs(x) - b.shoulder;
  const cut = covers <= 1 ? covers * b.upper : b.upper + (covers - 1) * b.fore;
  // Arms are sculpted at a slant: the distance along the sleeve is measured diagonally.
  const along = out * 0.644 + (hipHeight(b) + b.waist + b.trunk + b.shoulderUp - y) * 0.765;
  return out < 0 ? -1 : along - cut + noise(y * 30, z * 30, x) * 0.03;
}

/** Torn jersey, shirt or jacket. `open` is the width of the opening in front. */
export function top(s: Sculptor, { build, limbs, chest, belly }: Body, { surface = T.rag, dye = 'cloth', hem, jag = 0.09, holes = 0.62, sleeves = [1, 1], loose = 0.016, gore, open = 0 }: Top): void {
  const rags = tattered(hem ?? levels(build).hips - 0.06, jag, holes);
  const torn: Field = (x, y, z) => Math.max(rags(x, y, z), sleeve(build, x > 0 ? sleeves[0] : sleeves[1], x, y, z), open > 0 && z > 0.02 ? open * (0.7 + 0.5 * noise(y * 11, 3, 7)) - Math.abs(x) : -1);
  s.layer(surface, { cell: 0.025, blend: 0.04, dye, relief: folds(0.011), torn, gore: gore ?? chestBlood(build), soft: 0.035 }, (c) => {
    trunk(c, { limbs, chest, belly }, loose);
    c.on('chest').limb([0, 0.24, -0.012], [0, 0.285, -0.005], 0.075, 0.066);
    SIDES.forEach((side, i) => { if (sleeves[i] > 0) arm(c, side, build, limbs, loose); });
  });
}

export interface Bottom { readonly surface?: Surface; readonly dye?: Dye; /** Height of the hem of each leg. */ readonly hems?: readonly [number, number]; readonly loose?: number; readonly belt?: boolean }
export function trousers(s: Sculptor, { build, limbs, belly }: Body, { surface = T.ragHeavy, dye = 'trousers', hems = [0.12, 0.12], loose = 0.013, belt = true }: Bottom = {}): void {
  const cuffs = hems.map((hem) => tattered(hem, 0.05, 0.7));
  s.layer(surface, { cell: 0.0265, dye, relief: folds(0.01), torn: (x, y, z) => cuffs[x > 0 ? 0 : 1](x, y, z), soft: 0.03, gore: bloody([0.12, 0.6, 0.06], 0.17, 0.5) }, (c) => {
    c.on('hips').ball([0, -0.015, 0], [0.156 * belly, 0.12, 0.122 * belly]);
    for (const side of SIDES) leg(c, side, build, limbs * 1.04, loose);
  });
  if (!belt) return;
  s.layer(T.hideDark, { cell: 0.0215 }, (c) => { c.on('hips').hoop([0, 0.07, 0.003], 0.142 * belly, 0.017, 0.82); });
  s.fix('hips', (m) => m.box([0.05, 0.04, 0.014], [0, 0.05, 0.13 * belly], T.steel, { bevel: 0.005 }));
}

export function shoes(s: Sculptor, height = 0.09, size = 1, surface: Surface = T.boot, on: readonly Side[] = SIDES): void {
  s.layer(surface, { cell: 0.0215, blend: 0.025, soft: 0.02 }, (c) => { for (const side of on) boot(c, side, height, size); });
  s.layer(T.sole, { cell: 0.023, soft: 0 }, (c) => { for (const side of on) sole(c, side, size); });
}
export function barefoot(s: Sculptor, size = 1, on: readonly Side[] = SIDES): void {
  s.layer(T.flesh, { cell: 0.0185, blend: 0.018, dye: 'skin', relief: rot(0.002), soft: 0.02 }, (c) => { for (const side of on) bareFoot(c, side, size); });
}

/** Sparse hair: a cap of locks, with holes where the scalp has come off. */
export function hair(s: Sculptor, size: number, bald = 0.35, long = 0): void {
  const strands: Field = (x, y, z) => -Math.abs(Math.sin(Math.atan2(x, z + 0.02) * 17 + noise(x * 20, y * 12, z * 20) * 2)) * 0.007;
  const crown = 1.54;
  s.layer(T.hair, { cell: 0.0125, blend: 0.03, dye: 'hair', relief: strands, soft: 0.03, torn: (x, y, z) => Math.max((noise(x * 13 + 7, y * 13, z * 13) - bald) * 0.1, long === 0 && z > 0.03 ? crown + 0.1 + noise(x * 30, 1, 1) * 0.02 - y : -1) }, (c) => {
    c.on('head').ball([0, 0.152 * size, -0.022 * size], [0.094 * size, 0.1 * size, 0.11 * size]);
    if (long === 0) { c.ball([0, 0.08 * size, -0.07 * size], [0.07 * size, 0.07 * size, 0.045 * size]); return; }
    for (const side of SIDES) c.limb([side * 0.07 * size, 0.13 * size, 0], [side * 0.095 * size, -long * 0.55, 0.03], 0.04, 0.022, 1.3);
    c.on('tail').limb([0, 0.12, 0.02], [0, -long, -0.03], 0.085, 0.045, 0.45);
    c.on('head').limb([0, 0.13 * size, -0.07], [0, -0.02, -0.075], 0.075, 0.08, 0.6);
  });
}

/** An iron bar running through the body, with blood around it. */
export function impaled(s: Sculptor, at: Triple, length: number, tilt: number): void {
  s.fix('chest', (m) => {
    m.at(at, () => {
      m.cyl([0.014, 0.014, length], [0, -length * 0.45, 0], T.rust, { seg: 8 });
      for (let i = 0; i < 7; i++) m.ring(0.0145, 0.003, [0, -length * 0.42 + (i * length) / 7.5, 0], T.rust, { rx: HALF, seg: 8 });
    }, { rx: HALF + tilt, ry: 0.25 });
  });
}

/** Filthy bandages wrapped around a limb. */
export function bandage(s: Sculptor, side: Side, build: Build, thick: number): void {
  s.layer(T.rag, { cell: 0.014, relief: (x, y) => -Math.abs(Math.sin((y - Math.abs(x) * 0.8) * 95)) * 0.004, gore: () => 0.42, soft: 0.01 }, (c) => {
    c.on(limb('fore', side)).limb([0, -0.05, 0], [0, -build.fore * 0.92, 0], 0.044 * thick, 0.034 * thick);
  });
}
