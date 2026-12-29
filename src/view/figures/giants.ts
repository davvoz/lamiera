import type { Triple } from '../core/ModelBuilder';
import { arm, bloody, claw, deadHead, folds, leg, limb, most, rot, SIDES, tattered, wrist } from './anatomy';
import type { Clay } from './Clay';
import type { FigureDef } from './catalogue';
import { barefoot, type Body, levels, mouthBlood, shoes, trousers } from './garments';
import { type Build, HUMAN } from './rig';
import { noise } from './sdf';
import type { Sculptor } from './Sculptor';
import { T } from './tones';

const HALF = Math.PI / 2;

// ── Bloater ─────────────────────────────────────────────────
const BLOATED: Build = { ...HUMAN, hipWidth: 0.13, thigh: 0.38, shin: 0.36, shoulder: 0.25, shoulderUp: 0.22, neck: 0.3, headForward: 0.05, upper: 0.26, fore: 0.24, girth: 0.3 };
const PUSTULES: readonly (readonly [number, number, number, number])[] = [[0.15, 0.12, 0.3, 0.062], [-0.13, 0.0, 0.345, 0.076], [-0.26, 0.16, 0.16, 0.055], [0.28, 0.0, 0.17, 0.06], [0.03, 0.2, 0.305, 0.045], [0.06, -0.08, 0.33, 0.05], [0.13, 0.2, -0.2, 0.066], [-0.12, 0.1, -0.235, 0.075], [0.02, -0.02, -0.235, 0.05], [-0.22, -0.06, 0.24, 0.045]];

/** Taut, see-through belly: even from afar it must be clear that it bursts. */
function bloated(s: Sculptor): void {
  const body: Body = { build: BLOATED, limbs: 1.3, chest: 1.3, belly: 1.3 };
  const strain = (x: number, y: number, z: number): number => noise(x * 9, y * 9, z * 9) * 0.012 + rot(0.003)(x, y, z);
  s.layer(T.flesh, { cell: 0.0295, blend: 0.07, dye: 'skin', relief: strain, gore: most(mouthBlood(BLOATED), bloody([0.1, 0.92, 0.3], 0.2, 0.7)), soft: 0.05 }, (c) => {
    c.on('hips').ball([0, 0, 0.01], [0.23, 0.16, 0.2]);
    c.on('spine').ball([0, 0.06, 0.1], [0.34, 0.3, 0.33]);
    c.on('chest').ball([0, 0.13, 0], [0.25, 0.18, 0.19]).limb([0, 0.2, 0], [0, 0.31, 0.04], 0.11, 0.09);
    for (const side of SIDES) { arm(c, side, BLOATED, 1.45); leg(c, side, BLOATED, 1.4); }
  });
  s.layer(T.pus, { cell: 0.0185, blend: 0.004, relief: (x, y, z) => noise(x * 40, y * 40, z * 40) * 0.004, soft: 0 }, (c) => { for (const [x, y, z, r] of PUSTULES) c.on('spine').ball([x * 1.02, y, z > 0 ? z + 0.055 : z + 0.03], r); });
  s.layer(T.flesh, { cell: 0.014, blend: 0.014, dye: 'skin', soft: 0.015 }, (c) => { for (const side of SIDES) { wrist(c, side, BLOATED, 1.45); claw(c, side, 1.25); } });
  s.layer(T.rag, { cell: 0.0265, blend: 0.05, dye: 'cloth', relief: folds(0.01), torn: (x, y, z) => Math.max(tattered(1.2, 0.14, 0.5)(x, y, z), z > 0 ? 0.12 - Math.abs(x) : -1), soft: 0.04 }, (c) => {
    c.on('chest').ball([0, 0.13, 0], [0.272, 0.2, 0.21]).on('spine').ball([0, 0.1, 0.07], [0.352, 0.3, 0.33]);
    for (const side of SIDES) c.on(limb('arm', side)).limb([0, 0, 0], [0, -0.14, 0], 0.09, 0.085);
  });
  trousers(s, { ...body, limbs: 1.42, belly: 1.5 }, { hems: [0.26, 0.18], belt: false });
  barefoot(s, 1.2);
  deadHead(s, { size: 1.06, gaunt: 0 }, mouthBlood(BLOATED), T.pusEye);
}

// ── Brute and colossus ──────────────────────────────────────
const GIANT: Build = { hipWidth: 0.13, thigh: 0.36, shin: 0.34, ankle: 0.09, waist: 0.11, trunk: 0.17, neck: 0.25, headForward: 0.15, shoulder: 0.29, shoulderUp: 0.24, upper: 0.34, fore: 0.34, girth: 0.24 };

/** The colossus carries its head higher: the helmet must stick out between the shoulders. */
const ARMOURED: Build = { ...GIANT, neck: 0.31, headForward: 0.13 };

/** A mountain of muscle hunched forward; `mass` makes it bulkier. */
function mountain(c: Clay, mass: number): void {
  c.on('hips').ball([0, 0, 0], [0.19 * mass, 0.14, 0.15 * mass]);
  c.on('spine').ball([0, 0.07, 0.01], [0.19 * mass, 0.16, 0.15 * mass]);
  for (let i = 0; i < 3; i++) for (const side of SIDES) c.ball([side * 0.05, 0.0 + i * 0.065, 0.135 * mass], [0.045, 0.032, 0.026]);
  c.on('chest').ball([0, 0.12, -0.01], [0.27 * mass, 0.2, 0.18 * mass]).ball([0, 0.22, -0.1], [0.23 * mass, 0.17, 0.15]);
  c.limb([0, 0.22, 0.02], [0, 0.27, 0.12], 0.13, 0.095);
  for (const side of SIDES) {
    c.on('chest').ball([side * 0.115, 0.14, 0.13], [0.125, 0.085, 0.065], { rz: side * 0.15 });
    c.limb([side * 0.07, 0.27, -0.04], [side * 0.25, 0.25, -0.02], 0.11, 0.115);
    c.ball([side * 0.17, 0.05, -0.08], [0.1, 0.17, 0.085]);
  }
}
function hugeArm(c: Clay, side: 1 | -1, thick: number): void {
  const { upper, fore } = GIANT;
  c.on(limb('arm', side)).ball([side * 0.012, -0.01, 0], [0.125 * thick, 0.13 * thick, 0.125 * thick]).limb([0, 0, 0], [0, -upper, 0], 0.09 * thick, 0.07 * thick);
  c.ball([0, -upper * 0.5, 0.035], [0.07 * thick, 0.12, 0.068 * thick]).ball([0, -upper * 0.55, -0.035], [0.068 * thick, 0.12, 0.064 * thick]);
  c.on(limb('fore', side)).limb([0, 0, 0], [0, -fore, 0], 0.074 * thick, 0.056 * thick).ball([side * 0.01, -fore * 0.32, 0], [0.09 * thick, 0.125, 0.088 * thick]);
}
/** Raised veins on swollen muscles. */
const veins = (x: number, y: number, z: number): number => -Math.max(0, 0.16 - Math.abs(noise(x * 11, y * 6, z * 11))) * 0.045 + rot(0.0035)(x, y, z);

function chain(s: Sculptor, points: readonly Triple[], size: number): void {
  s.fix('chest', (m) => points.forEach((p, i) => m.at(p, () => m.ring(size, size * 0.32, [0, 0, 0], T.steel, { seg: 10 }), { rz: i * 0.4, ry: i % 2 === 0 ? 0.2 : HALF })));
}
const diagonal = (from: Triple, to: Triple, belly: number, count: number): Triple[] => Array.from({ length: count }, (_, i) => {
  const t = i / (count - 1);
  return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t + Math.sin(t * Math.PI) * belly];
});

function brute(s: Sculptor): void {
  const { chest } = levels(GIANT);
  const gore = most(bloody([0, chest + 0.12, 0.24], 0.24, 1), bloody([-0.2, chest, 0.1], 0.22, 0.8), (x) => (Math.abs(x) - 0.68) * 5);
  s.layer(T.flesh, { cell: 0.0295, blend: 0.045, dye: 'skin', relief: veins, gore, soft: 0.045 }, (c) => {
    mountain(c, 1);
    hugeArm(c, 1, 1); hugeArm(c, -1, 1.22);
    for (const side of SIDES) leg(c, side, GIANT, 1.62);
  });
  s.layer(T.flesh, { cell: 0.0215, blend: 0.02, dye: 'skin', relief: rot(0.003), gore: () => 0.6, soft: 0.02 }, (c) => { claw(c, 1, 1.85); claw(c, -1, 2.2); });
  // Bone splinters sprouting from the hump.
  s.layer(T.bone, { cell: 0.0185, blend: 0.01, relief: rot(0.003), gore: (_x, y) => 1.15 - (y - 1.35) * 5, soft: 0 }, (c) => {
    for (const [x, y, z, h] of [[0.02, 0.33, -0.17, 0.17], [-0.1, 0.32, -0.15, 0.13], [0.13, 0.31, -0.14, 0.15], [0.04, 0.2, -0.22, 0.12], [-0.07, 0.16, -0.23, 0.1]]) c.on('chest').limb([x, y, z], [x * 1.5, y + h * 0.75, z - h * 0.7], 0.026, 0.006);
  });
  trousers(s, { build: GIANT, limbs: 1.62, chest: 1, belly: 1.28 }, { hems: [0.3, 0.24], loose: 0.014 });
  barefoot(s, 1.5);
  // Plate bolted to the shoulder and broken chains.
  s.layer(T.rust, { cell: 0.02, crisp: 0.005, soft: 0 }, (c) => {
    c.on('armL').ball([0.02, 0.01, 0], [0.155, 0.16, 0.16]);
    c.carve(() => { c.ball([-0.012, -0.03, 0], [0.145, 0.165, 0.15]).slab([0, -0.17, 0], [0.3, 0.12, 0.3], 0.01).slab([-0.17, 0, 0], [0.12, 0.3, 0.3], 0.01); });
  });
  s.fix('armL', (m) => { for (const [y, z] of [[0.07, 0.08], [0.07, -0.08], [-0.02, 0.11], [-0.02, -0.11]]) m.cyl([0.014, 0.014, 0.03], [0.13, y, z], T.bright, { rz: HALF, seg: 6 }); });
  chain(s, diagonal([0.27, 0.36, 0.08], [-0.24, -0.06, 0.12], 0.17, 13), 0.027);
  s.layer(T.steel, { cell: 0.02, soft: 0 }, (c) => { for (const side of SIDES) c.on(limb('fore', side)).hoop([0, -0.27, 0], side === 1 ? 0.07 : 0.085, 0.018); });
  s.fix('foreR', (m) => { for (let i = 0; i < 4; i++) m.at([-0.09, -0.3 - i * 0.045, 0.02], () => m.ring(0.022, 0.0075, [0, 0, 0], T.steel, { seg: 10 }), { ry: (i % 2) * HALF }); });
  deadHead(s, { size: 1.24, gaunt: 0.2 }, most(mouthBlood(GIANT), bloody([0, chest + 0.15, 0.25], 0.2, 1)), T.redAmber);
}

/** Shell of embossed sheet metal: a piece of car body with a folded edge. */
function bodywork(c: Clay, at: Triple, half: Triple, turn: { rx?: number; ry?: number; rz?: number }): void {
  c.slab(at, half, 0.018, turn);
}

/** Car body plates bolted on, a tire as a pauldron, a bucket welded to the head. */
function colossus(s: Sculptor): void {
  s.layer(T.flesh, { cell: 0.031, blend: 0.045, dye: 'skin', relief: veins, gore: (x) => (Math.abs(x) - 0.7) * 4, soft: 0.045 }, (c) => {
    mountain(c, 1.06);
    for (const side of SIDES) { hugeArm(c, side, 1.16); leg(c, side, GIANT, 1.75); }
  });
  s.layer(T.flesh, { cell: 0.0225, blend: 0.02, dye: 'skin', relief: rot(0.003), soft: 0.02 }, (c) => { for (const side of SIDES) claw(c, side, 2); });
  trousers(s, { build: GIANT, limbs: 1.76, chest: 1, belly: 1.36 }, { hems: [0.2, 0.2], loose: 0.016 });
  shoes(s, 0.2, 1.55);
  // Hood on the chest, car door on the back, license plate on the belly.
  s.layer(T.blue, { cell: 0.0215, blend: 0.02, crisp: 0.012, soft: 0 }, (c) => {
    c.on('chest'); bodywork(c, [0, 0.11, 0.225], [0.24, 0.165, 0.03], { rx: 0.12 });
    c.limb([-0.12, 0.0, 0.25], [-0.09, 0.24, 0.235], 0.016, 0.016).limb([0.12, 0.0, 0.25], [0.09, 0.24, 0.235], 0.016, 0.016);
    for (const side of SIDES) bodywork(c, [side * 0.235, 0.09, 0.13], [0.03, 0.14, 0.12], { ry: -side * 0.35 });
  });
  s.layer(T.red, { cell: 0.023, crisp: 0.01, soft: 0 }, (c) => {
    c.on('chest'); bodywork(c, [0, 0.12, -0.285], [0.27, 0.24, 0.032], { rx: -0.1 });
    c.carve(() => { c.slab([0.02, 0.24, -0.3], [0.19, 0.085, 0.08], 0.03, { rx: -0.1 }); });
  });
  s.layer(T.rust, { cell: 0.023, soft: 0 }, (c) => { c.on('hips').slab([0, -0.09, 0.2], [0.13, 0.14, 0.018], 0.01, { rx: -0.08 }).slab([0.21, -0.06, 0.03], [0.018, 0.13, 0.11], 0.01, { rz: 0.12 }).slab([-0.21, -0.06, 0.03], [0.018, 0.13, 0.11], 0.01, { rz: -0.12 }); });
  s.fix('hips', (m) => { m.box([0.2, 0.055, 0.012], [0, -0.05, 0.216], T.white, { bevel: 0.004 }); });
  s.fix('chest', (m) => {
    for (const x of [-0.2, 0.2]) for (const y of [0.0, 0.22]) m.cyl([0.017, 0.017, 0.025], [x, y, 0.245], T.bright, { rx: HALF, seg: 6 });
    m.box([0.06, 0.02, 0.02], [0.15, 0.1, -0.325], T.bright, { bevel: 0.006 });
    // Exhaust pipes smoking behind the nape.
    for (const x of [-0.17, 0.17]) { m.cyl([0.034, 0.034, 0.42], [x, 0.16, -0.36], T.rust, { rz: x * 0.7, seg: 12 }); }
  });
  // Tire on the left, steel dome with spikes on the right.
  s.layer(T.tyre, { cell: 0.023, relief: (x, y, z) => -Math.max(0, Math.sin(Math.atan2(z, x - 0.3) * 22 + y * 30)) * 0.008, soft: 0 }, (c) => { c.on('armL').hoop([0.025, 0.015, 0], 0.135, 0.056, 1, { rz: -0.75 }); });
  s.layer(T.steel, { cell: 0.0215, crisp: 0.005, soft: 0 }, (c) => {
    c.on('armR').ball([-0.02, 0.0, 0], [0.18, 0.185, 0.185]);
    c.carve(() => { c.ball([0.01, -0.04, 0], [0.168, 0.185, 0.172]).slab([0.03, -0.2, 0], [0.3, 0.13, 0.3], 0.01); });
  });
  s.fix('armR', (m) => { for (const [x, y, z] of [[-0.14, 0.1, 0], [-0.1, 0.09, 0.11], [-0.1, 0.09, -0.11], [-0.18, 0.01, 0.05], [-0.18, 0.01, -0.06]]) m.at([x, y, z], () => m.cyl([0.002, 0.024, 0.13], [0, 0, 0], T.bright, { seg: 7 }), { rz: 0.75, rx: z * 4 }); });
  s.layer(T.steel, { cell: 0.0215, soft: 0, relief: (x, y) => -Math.abs(Math.sin((y + x * 0.2) * 70)) * 0.012 }, (c) => { for (const side of SIDES) c.on(limb('fore', side)).limb([0, -0.14, 0], [0, -0.3, 0], 0.115, 0.096); });
  chain(s, diagonal([-0.3, 0.33, 0.12], [0.24, -0.12, 0.2], 0.1, 14), 0.03);
  bucketHelm(s);
}

function bucketHelm(s: Sculptor): void {
  s.layer(T.flesh, { cell: 0.024, dye: 'skin' }, (c) => { c.on('head').ball([0, 0.08, 0.02], [0.085, 0.11, 0.095]); });
  s.layer(T.olive, { cell: 0.014, blend: 0.008, crisp: 0.004, soft: 0 }, (c) => {
    c.on('head').limb([0, 0.06, 0.01], [0, 0.17, 0.0], 0.128, 0.112).slab([0, 0.205, 0.0], [0.105, 0.05, 0.105], 0.04).hoop([0, 0.0, 0.012], 0.122, 0.014);
    // Plate welded over the face and reinforcing crest.
    c.slab([0, 0.06, 0.125], [0.075, 0.075, 0.022], 0.012).limb([0, 0.265, -0.08], [0, 0.25, 0.1], 0.016, 0.016);
    c.carve(() => {
      for (const side of SIDES) c.slab([side * 0.043, 0.13, 0.13], [0.031, 0.0125, 0.06], 0.006, { rz: side * 0.18 });
      for (let i = -2; i <= 2; i++) c.slab([i * 0.024, 0.045, 0.16], [0.0065, 0.035, 0.03], 0.004);
      c.on('head').slab([0, -0.1, 0], [0.3, 0.085, 0.3], 0.01);
    });
  });
  s.fix('head', (m) => {
    for (const side of SIDES) { m.box([0.05, 0.02, 0.02], [side * 0.043, 0.12, 0.112], T.redEye, { rz: side * 0.18, bevel: 0.003 }); m.cyl([0.017, 0.017, 0.03], [side * 0.125, 0.09, 0.0], T.bright, { rz: HALF, seg: 6 }); }
  });
}

export const BLOATEDS: readonly FigureDef[] = [{ build: BLOATED, sculpt: bloated }];
export const BRUTES: readonly FigureDef[] = [{ build: GIANT, sculpt: brute }];
export const COLOSSI: readonly FigureDef[] = [{ build: ARMOURED, sculpt: colossus }];
