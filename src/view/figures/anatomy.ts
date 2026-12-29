import type { Triple } from '../core/ModelBuilder';
import type { Clay } from './Clay';
import type { Bone, Build } from './rig';
import { type Field, noise, ramp } from './sdf';
import type { Sculptor } from './Sculptor';
import { T } from './tones';

export type Side = 1 | -1;
type Limb = 'arm' | 'fore' | 'hand' | 'thigh' | 'shin' | 'foot';
export const SIDES: readonly Side[] = [1, -1];
export const limb = (part: Limb, side: Side): Bone => `${part}${side === 1 ? 'L' : 'R'}`;

/** Folds of fabric: broad waves broken by ripples. */
export const folds = (size: number, scale = 1): Field => (x, y, z) => {
  const slant = y * 15 * scale + noise(x * 6, y * 5, z * 6) * 2.6 + (x - z) * 9;
  return -((1 - Math.abs(Math.sin(slant))) ** 2) * size * 1.7 + noise(x * 8, y * 5, z * 8) * size * 0.45;
};
/** Rotten flesh: furrows and lumps. */
export const rot = (size: number): Field => (x, y, z) => noise(x * 26, y * 26, z * 26) * size + noise(x * 11 + 5, y * 11, z * 11) * size;
/** Torn hem: below height `hem` the fabric ends in tatters; here and there a hole. */
export const tattered = (hem: number, jag = 0.09, holes = 0.62): Field => (x, y, z) => {
  const edge = hem + noise(x * 17 + 3, z * 17, 1.5) * jag - y;
  const hole = (noise(x * 9 + 31, y * 9, z * 9) - holes) * 0.12;
  return Math.max(edge, hole);
};
/** Blood dripped around a point, more below than above. */
export const bloody = ([cx, cy, cz]: Triple, radius: number, strength = 1): Field => (x, y, z) => strength * (1 - ramp(radius * 0.25, radius, Math.hypot(x - cx, (y - cy) * (y < cy ? 0.6 : 1.3), z - cz)));
export const most = (...fields: Field[]): Field => (x, y, z) => Math.max(...fields.map((f) => f(x, y, z)));

export interface Flesh { /** Thickness of the limbs. */ readonly limbs: number; /** Width of the chest. */ readonly chest: number; readonly belly: number }

export function trunk(c: Clay, { chest, belly }: Flesh, grow = 0): void {
  const g = (r: number): number => r + grow;
  c.on('hips').ball([0, -0.01, 0], [g(0.15 * belly), g(0.115), g(0.11 * belly)]);
  for (const s of SIDES) c.ball([s * 0.07, -0.06, -0.04], g(0.08 * belly));
  c.on('spine').ball([0, 0.06, 0.01], [g(0.128 * belly), g(0.13), g(0.095 * belly)]);
  c.on('chest').ball([0, 0.1, 0], [g(0.158 * chest), g(0.17), g(0.108 * chest)]);
  for (const s of SIDES) {
    c.ball([s * 0.072 * chest, 0.145, 0.066 * chest], [g(0.08 * chest), g(0.058), g(0.042)]);
    c.limb([s * 0.05, 0.27, -0.03], [s * 0.15 * chest, 0.235, -0.015], g(0.05), g(0.058 * chest));
    c.ball([s * 0.08 * chest, 0.12, -0.065], [g(0.075 * chest), g(0.12), g(0.045)]);
  }
}

export function neck(c: Clay, { neck: height, headForward }: Build, radius: number): void {
  c.on('chest').limb([0, 0.24, -0.015], [0, height + 0.02, headForward - 0.012], radius * 1.15, radius);
}

export function arm(c: Clay, side: Side, { upper, fore }: Build, thick: number, grow = 0): void {
  const g = (r: number): number => r * thick + grow;
  c.on(limb('arm', side)).ball([0, -0.02, 0], [g(0.06), g(0.072), g(0.062)]).limb([0, 0, 0], [0, -upper, 0], g(0.048), g(0.038));
  c.ball([0, -upper * 0.46, 0.016], [g(0.041), g(0.085), g(0.042)]).ball([0, -upper * 0.55, -0.018], [g(0.038), g(0.09), g(0.038)]);
  c.on(limb('fore', side)).limb([0, 0, 0], [0, -fore, 0], g(0.04), g(0.026)).ball([0, -fore * 0.3, 0], [g(0.043), g(0.08), g(0.044)]);
}

/** The thin half of the forearm, for the finer mesh of the hands: in the one of the body it is narrower than a cell and would vanish, leaving the hand in mid-air. */
export function wrist(c: Clay, side: Side, { fore }: Build, thick: number): void {
  c.on(limb('fore', side)).limb([0, -fore * 0.4, 0], [0, -fore - 0.02, 0], 0.035 * thick, 0.027 * thick);
}

export function leg(c: Clay, side: Side, { thigh, shin }: Build, thick: number, grow = 0): void {
  const g = (r: number): number => r * thick + grow;
  c.on(limb('thigh', side)).limb([0, 0.01, 0], [0, -thigh, 0], g(0.08), g(0.05)).ball([0, -thigh * 0.38, 0.018], [g(0.07), g(0.15), g(0.062)]);
  c.on(limb('shin', side)).limb([0, 0, 0], [0, -shin, 0], g(0.05), g(0.034)).ball([0, -shin * 0.3, -0.022], [g(0.048), g(0.1), g(0.046)]).ball([0, 0, 0.012], g(0.05));
}

/** Fist closed around a handle. */
export function fist(c: Clay, side: Side, size = 1): void {
  const v = (x: number, y: number, z: number): Triple => [x * size, y * size, z * size];
  c.on(limb('hand', side)).slab(v(0, -0.055, 0), v(0.024, 0.042, 0.04), 0.018 * size);
  for (let i = 0; i < 4; i++) c.limb(v(side * 0.012, -0.092, 0.03 - i * 0.02), v(-side * 0.03, -0.084, 0.03 - i * 0.02), 0.0125 * size, 0.0115 * size);
  c.limb(v(-side * 0.012, -0.04, 0.036), v(-side * 0.034, -0.078, 0.03), 0.014 * size, 0.012 * size);
}

/** Hand open like a claw. */
export function claw(c: Clay, side: Side, size = 1): void {
  const v = (x: number, y: number, z: number): Triple => [x * size, y * size, z * size];
  c.on(limb('hand', side)).slab(v(0, -0.045, 0), v(0.017, 0.045, 0.038), 0.014 * size);
  for (let i = 0; i < 4; i++) {
    const z = 0.031 - i * 0.021;
    const long = i === 0 || i === 3 ? 0.9 : 1.05;
    c.limb(v(0, -0.08, z), v(-side * 0.006, -0.08 - 0.045 * long, z * 1.3), 0.0105 * size, 0.0095 * size);
    c.limb(v(-side * 0.006, -0.08 - 0.045 * long, z * 1.3), v(-side * 0.032, -0.08 - 0.085 * long, z * 1.45), 0.0095 * size, 0.006 * size);
  }
  c.limb(v(0, -0.025, 0.034), v(-side * 0.016, -0.075, 0.066), 0.012 * size, 0.008 * size);
}

export function bareFoot(c: Clay, side: Side, size = 1): void {
  c.on(limb('foot', side)).limb([0, 0, -0.012], [0, -0.055 * size, -0.03 * size], 0.034 * size, 0.034 * size).limb([0, -0.045 * size, -0.02], [side * 0.008, -0.068 * size, 0.13 * size], 0.036 * size, 0.024 * size);
  for (let i = 0; i < 4; i++) c.ball([side * (0.026 - i * 0.018), -0.074 * size, (0.142 - i * 0.008) * size], 0.013 * size);
}

/** Boot with a shaft; the sole is a separate layer. */
export function boot(c: Clay, side: Side, height = 0.17, size = 1): void {
  c.on(limb('shin', side)).limb([0, -0.39 + height, 0], [0, -0.38, 0], 0.056 * size, 0.049 * size);
  c.on(limb('foot', side)).limb([0, 0, 0], [0, -0.045, -0.018], 0.05 * size, 0.048 * size).limb([0, -0.03, 0], [0, -0.052, 0.115 * size], 0.048 * size, 0.04 * size).ball([0, -0.05, 0.135 * size], [0.05 * size, 0.04, 0.05 * size]);
}
export function sole(c: Clay, side: Side, size = 1): void {
  c.on(limb('foot', side)).slab([0, -0.079, 0.052 * size], [0.047 * size, 0.013, 0.112 * size], 0.012);
}

export interface Skull { /** Size of the head. */ readonly size: number; readonly gaunt: number; readonly jawDrop?: number }

/** Head of a dead man: skull, cheekbones, hollow sockets, worn nose, jaw that moves by itself. */
export function deadHead(s: Sculptor, { size, gaunt }: Skull, gore: Field, eye: (typeof T)['deadEye'] = T.deadEye): void {
  const v = (x: number, y: number, z: number): Triple => [x * size, y * size, z * size];
  s.layer(T.flesh, { cell: 0.014, blend: 0.028 * size, crisp: 0.014, dye: 'skin', relief: rot(0.0022), gore, soft: 0.02 }, (c) => {
    c.on('head').ball(v(0, 0.145, -0.012), v(0.084, 0.098, 0.102)).ball(v(0, 0.075, 0.035), v(0.062 - gaunt * 0.008, 0.075, 0.062));
    for (const side of SIDES) {
      c.ball(v(side * 0.052, 0.08, 0.055), v(0.024, 0.017, 0.03)).limb(v(side * 0.018, 0.132, 0.092), v(side * 0.062, 0.128, 0.068), 0.015 * size, 0.014 * size);
      c.ball(v(side * 0.086, 0.095, -0.005), v(0.012, 0.03, 0.02), { ry: side * 0.4 });
    }
    c.limb(v(0, 0.12, 0.094), v(0, 0.075, 0.108), 0.01 * size, 0.014 * size);
    c.carve(() => {
      for (const side of SIDES) {
        c.ball(v(side * 0.034, 0.104, 0.1), v(0.022, 0.018, 0.026));
        c.ball(v(side * 0.07, 0.04, 0.045), v(0.022 + gaunt * 0.006, 0.032, 0.03));
      }
      c.ball(v(0, 0.026, 0.1), v(0.036, 0.022, 0.045));
    });
  });
  s.layer(T.flesh, { cell: 0.014, blend: 0.02, crisp: 0.01, dye: 'skin', relief: rot(0.002), gore, soft: 0 }, (c) => {
    c.on('jaw').limb(v(0.05, -0.012, 0.012), v(0.02, -0.06, 0.078), 0.018 * size, 0.017 * size).limb(v(-0.05, -0.012, 0.012), v(-0.02, -0.06, 0.078), 0.018 * size, 0.017 * size).limb(v(-0.02, -0.06, 0.08), v(0.02, -0.06, 0.08), 0.017 * size, 0.017 * size);
  });
  s.layer(T.socket, { cell: 0.021, soft: 0 }, (c) => { c.on('head').ball(v(0, 0.075, 0.035), v(0.052, 0.062, 0.05)); });
  s.fix('head', (m) => {
    for (const side of SIDES) m.ball(0.0125 * size, v(side * 0.034, 0.103, 0.083), eye, { seg: 8 });
    for (let i = 0; i < 6; i++) m.box([0.011 * size, 0.02 * size, 0.008], v((i - 2.5) * 0.0125, 0.024, 0.088 - Math.abs(i - 2.5) * 0.004), T.tooth, { bevel: 0.003 });
  });
  s.fix('jaw', (m) => {
    for (let i = 0; i < 6; i++) m.box([0.01 * size, 0.017 * size, 0.008], v((i - 2.5) * 0.0115, -0.047, 0.088 - Math.abs(i - 2.5) * 0.004), T.tooth, { bevel: 0.003 });
  });
}
