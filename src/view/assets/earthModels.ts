import type { ModelBuilder } from '../core/ModelBuilder';
import { P } from './palette';
import type { Draw } from './wallModels';

const HALF = Math.PI / 2;
const H = 2;
/** Depth of a trench, in tiles. */
export const PIT_DEPTH = 0.62;
const WHEEL_RADIUS = 0.24;

/** Uneven clods in a line along z. */
const clods = (m: ModelBuilder, x: number, count: number, size: number): void => {
  for (let i = 0; i < count; i++) m.rock(size * m.rand(0.7, 1.25), [x + m.rand(-0.03, 0.03), 0.005, -0.46 + (i / (count - 1)) * 0.92], i % 3 ? P.earth : P.soil, { sy: 0.6 });
};

/** Packed soil held up by stakes and planks. */
const packed = (m: ModelBuilder, x: number, width: number): void => {
  for (let i = 0; i < 5; i++) m.box([width, 0.4, 0.44 - i * 0.045], [x, i * 0.36, 0], i % 2 ? P.earth : P.soil, { bend: 0.028, bevel: 0.05 });
  for (let i = 0; i < 3; i++) m.rock(0.09, [x + m.rand(-0.15, 0.15), 1.84, m.rand(-0.08, 0.08)], P.earth, { sy: 0.7 });
};

const sacks = (m: ModelBuilder, x: number, length: number, rows: number): void => {
  for (let row = 0; row < rows; row++)
    for (const z of [-0.13, 0.13])
      m.box([length, 0.2, 0.27], [x + (row % 2 ? 0.03 : -0.03), row * 0.185, z * (1 - row * 0.12)], (row + Math.sign(z)) % 2 ? P.canvas : P.sackPale, { bevel: 0.085, bend: 0.014, ry: m.rand(-0.05, 0.05) });
};

const courses = (m: ModelBuilder, x: number, width: number): void => {
  m.box([width, 1.94, 0.2], [x, 0, 0], P.mortar, { bevel: 0.008 });
  for (let row = 0; row < 10; row++) {
    const shift = row % 2 ? 0.07 : 0;
    for (const part of [-0.5, 0.5]) m.box([width / 2 - 0.02, 0.17, 0.26], [x + (part * width) / 2 + shift * 0.2, row * 0.194 + 0.01, 0], (row + Math.round(part)) % 3 ? P.terracotta : P.terracottaDark, { bevel: 0.014 });
  }
};

/** Stones set in mortar as they come. */
const rubbleWork = (m: ModelBuilder, x: number, width: number): void => {
  m.box([width, 1.86, 0.24], [x, 0, 0], P.mortar, { bend: 0.02 });
  const tones = [P.concrete, P.concreteDark, P.brick, P.concrete, P.plaster];
  for (let row = 0; row < 7; row++)
    for (const z of [-0.11, 0.11])
      for (const part of [-0.26, 0.26]) m.rock(m.rand(0.13, 0.17), [x + part * width + m.rand(-0.03, 0.03), 0.14 + row * 0.27, z], tones[Math.floor(m.rand(0, tones.length))], { sy: 0.85 });
};

export const EARTH_WALLS: Readonly<Record<string, Draw>> = {
  'earthwall.post': (m) => {
    packed(m, 0, 0.44);
    for (const z of [-0.24, 0.24]) m.cyl([0.045, 0.06, 1.95], [0, 0, z], P.log, { seg: 7, rx: -z * 0.3, bend: 0.008 });
  },
  'earthwall.arm': (m) => {
    packed(m, 0.27, 0.54);
    for (const z of [-1, 1]) {
      m.cyl([0.04, 0.055, 1.8], [0.4, 0, z * 0.25], P.log, { seg: 7, rx: -z * 0.08, bend: 0.008 });
      for (const y of [0.35, 1]) m.box([0.54, 0.16, 0.04], [0.27, y, z * (0.255 - y * 0.05)], P.plankDark, { rz: m.rand(-0.03, 0.03) });
    }
  },
  'sandbags.post': (m) => { sacks(m, 0, 0.46, 5); },
  'sandbags.arm': (m) => { sacks(m, 0.29, 0.44, 5); },
  'newbrick.post': (m) => {
    courses(m, 0, 0.3);
    m.box([0.36, 0.08, 0.36], [0, 1.94, 0], P.concrete, { bevel: 0.02 });
  },
  'newbrick.arm': (m) => {
    courses(m, 0.28, 0.5);
    m.box([0.54, 0.06, 0.32], [0.27, 1.94, 0], P.concrete, { bevel: 0.02 });
  },
  'concretewall.post': (m) => { rubbleWork(m, 0, 0.42); },
  'concretewall.arm': (m) => { rubbleWork(m, 0.28, 0.5); },
  'reinforced.post': (m) => {
    m.box([0.46, H + 0.1, 0.46], [0, 0, 0], P.concrete, { bevel: 0.04 });
    m.box([0.52, 0.16, 0.52], [0, 0, 0], P.concreteDark, { bevel: 0.03 });
    m.box([0.5, 0.08, 0.5], [0, 1.52, 0], P.dark, { bevel: 0.012 });
    for (const x of [-0.12, 0.12]) for (const z of [-0.12, 0.12]) m.cyl([0.016, 0.016, 0.26], [x, H + 0.08, z], P.rust, { seg: 5, rz: m.rand(-0.15, 0.15) });
  },
  'reinforced.arm': (m) => {
    m.box([0.54, H + 0.02, 0.36], [0.27, 0, 0], P.concrete, { bevel: 0.03 });
    m.box([0.54, 0.16, 0.46], [0.27, 0, 0], P.concreteDark, { bevel: 0.03 });
    for (const y of [0.62, 1.52]) m.box([0.54, 0.08, 0.4], [0.27, y, 0], P.dark, { bevel: 0.012 });
    for (const x of [0.12, 0.27, 0.42]) m.cyl([0.016, 0.016, 0.24], [x, H, m.rand(-0.08, 0.08)], P.rust, { seg: 5, rz: m.rand(-0.25, 0.25) });
  },
};

const drum = (m: ModelBuilder): void => {
  // The axis runs along z, with the mouth towards the front.
  m.cyl([0.36, 0.24, 0.26], [0, -0.13, -0.24], P.mustard, { rx: HALF, seg: 16 });
  m.cyl([0.36, 0.36, 0.2], [0, -0.1, -0.02], P.mustard, { rx: HALF, seg: 16 });
  m.cyl([0.2, 0.36, 0.3], [0, -0.15, 0.22], P.mustard, { rx: HALF, seg: 16, open: true });
  m.ring(0.37, 0.025, [0, 0, -0.02], P.dark, { seg: 20 });
  m.ring(0.2, 0.025, [0, 0, 0.37], P.steel, { seg: 16 });
  m.cyl([0.18, 0.18, 0.02], [0, -0.01, 0.3], P.concreteDark, { rx: HALF, seg: 14 });
  for (let i = 0; i < 3; i++) m.box([0.05, 0.16, 0.05], [Math.cos(i * 2.09) * 0.33, Math.sin(i * 2.09) * 0.33 - 0.08, 0.1], P.rust);
};
const mixerBase = (m: ModelBuilder): void => {
  for (const x of [-0.4, 0.4]) {
    m.box([0.07, 0.62, 0.07], [x, 0, 0.18], P.dark, { rx: -0.25 });
    m.box([0.07, 0.62, 0.07], [x, 0, -0.18], P.dark, { rx: 0.25 });
    m.box([0.08, 0.07, 0.72], [x, 0, 0], P.steel);
  }
  m.box([0.8, 0.07, 0.07], [0, 0.02, -0.3], P.steel);
  m.box([0.3, 0.3, 0.2], [0.24, 0.06, -0.33], P.teal);
  m.ring(0.1, 0.014, [0.42, 0.24, -0.33], P.rubber, { ry: HALF, seg: 12 });
  m.ball(0.025, [0.24, 0.3, -0.21], P.lampRed);
  m.box([0.36, 0.05, 0.24], [-0.06, 0.02, 0.36], P.concreteDark, { bend: 0.02 });
};

const wheel = (m: ModelBuilder): void => {
  m.ring(WHEEL_RADIUS - 0.03, 0.035, [0, 0, 0], P.rubber, { seg: 18 });
  for (let i = 0; i < 4; i++) m.box([0.4, 0.035, 0.025], [0, -0.0175, 0], P.steel, { rz: i * (Math.PI / 4), bevel: 0.006 });
  m.cyl([0.045, 0.045, 0.08], [0, -0.04, 0], P.rust, { rx: HALF, seg: 8 });
};
/** Open towards the top, with the shafts towards +x: whoever pulls it stands there. */
const cartBody = (m: ModelBuilder): void => {
  m.box([0.78, 0.06, 0.52], [-0.08, 0.3, 0], P.plankDark);
  for (const z of [-0.27, 0.27]) for (const y of [0.35, 0.49]) m.box([0.82, 0.13, 0.04], [-0.08, y, z], y > 0.4 ? P.plankPale : P.plank, { bevel: 0.01, rz: m.rand(-0.012, 0.012) });
  for (const x of [-0.48, 0.32]) for (const y of [0.35, 0.49]) m.box([0.04, 0.13, 0.52], [x, y, 0], P.plank, { bevel: 0.01 });
  for (const z of [-0.22, 0.22]) m.box([0.62, 0.05, 0.05], [0.56, 0.36, z], P.log, { rz: 0.32 });
  m.cyl([0.022, 0.022, 0.5], [0.84, 0.23, 0], P.rust, { rx: HALF, seg: 8 });
  m.cyl([0.025, 0.025, 0.72], [-0.1, WHEEL_RADIUS - 0.36, 0], P.steel, { rx: HALF, seg: 8 });
};
export const WHEEL = { x: -0.1, y: WHEEL_RADIUS, z: 0.35, radius: WHEEL_RADIUS } as const;
export const DRUM = { y: 0.74, tilt: -0.55 } as const;

export const EARTH_MODELS: Readonly<Record<string, Draw>> = {
  ...EARTH_WALLS,
  /** For icons and previews: a hole seen from above. In the world the pieces below are used. */
  trench: (m) => {
    m.box([0.86, 0.04, 0.86], [0, -0.4, 0], P.soil);
    for (let side = 0; side < 4; side++) m.at([0, 0, 0], () => {
      m.box([0.07, 0.42, 1], [0.465, -0.4, 0], side % 2 ? P.soil : P.earth, { bend: 0.012 });
      clods(m, 0.45, 8, 0.07);
    }, { ry: side * HALF });
  },
  'trench.floor': (m) => {
    m.box([1.02, 0.06, 1.02], [0, -PIT_DEPTH - 0.05, 0], P.pit, { bevel: 0.004 });
    for (let i = 0; i < 4; i++) m.rock(0.05, [m.rand(-0.35, 0.35), -PIT_DEPTH + 0.01, m.rand(-0.35, 0.35)], P.earth);
  },
  'trench.wall': (m) => {
    // Darker towards the bottom, where little light gets in.
    m.box([0.12, PIT_DEPTH + 0.06, 1.02], [0.51, -PIT_DEPTH - 0.02, 0], P.pit, { rz: -0.16, bevel: 0.01 });
    m.box([0.1, 0.26, 1.02], [0.5, -0.25, 0], P.soil, { rz: -0.16, bend: 0.012 });
    for (let i = 0; i < 4; i++) m.rock(0.055, [0.44, m.rand(-0.5, -0.12), m.rand(-0.42, 0.42)], i % 2 ? P.concreteDark : P.soil);
    clods(m, 0.5, 9, 0.065);
  },
  'trench.corner': (m) => {
    m.cyl([0.05, 0.16, PIT_DEPTH + 0.02], [0.5, -PIT_DEPTH, 0.5], P.soil, { seg: 7, bend: 0.01 });
    m.rock(0.08, [0.5, 0.005, 0.5], P.earth, { sy: 0.6 });
  },
  mixerbase: mixerBase,
  mixerdrum: drum,
  mixer: (m) => {
    mixerBase(m);
    m.at([0, DRUM.y, 0], () => drum(m), { rx: DRUM.tilt });
  },
  cartbody: cartBody,
  cartwheel: wheel,
  cartload: (m) => {
    for (let i = 0; i < 16; i++) m.rock(m.rand(0.09, 0.15), [-0.08 + m.rand(-0.28, 0.28), m.rand(-0.04, 0.07), m.rand(-0.15, 0.15)], [P.earth, P.concrete, P.soil, P.rust][i % 4]);
    m.box([0.6, 0.12, 0.4], [-0.08, -0.13, 0], P.earth, { bend: 0.02 });
    m.cyl([0.05, 0.05, 0.6], [0.02, -0.25, 0.08], P.bark, { rz: 1.4, ry: 0.3, seg: 7 });
  },
  cart: (m) => {
    cartBody(m);
    for (const z of [-WHEEL.z, WHEEL.z]) m.at([WHEEL.x, WHEEL.y, z], () => wheel(m));
  },
};
