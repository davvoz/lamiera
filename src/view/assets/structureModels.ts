import { glow, type ModelBuilder, type Surface } from '../core/ModelBuilder';
import { P } from './palette';
import type { Draw } from './wallModels';

const HALF = Math.PI / 2;
const legs = (m: ModelBuilder, w: number, d: number, h: number, s: Surface, t = 0.08): void => {
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) m.box([t, h, t], [x, 0, z], s);
};
const bottle = (m: ModelBuilder, x: number, y: number, z: number, s: Surface, size = 1): void => {
  m.cyl([0.04 * size, 0.045 * size, 0.13 * size], [x, y, z], s, { seg: 8 });
  m.cyl([0.015 * size, 0.03 * size, 0.07 * size], [x, y + 0.13 * size, z], s, { seg: 8 });
};
const bench = (m: ModelBuilder, top: Surface): void => {
  legs(m, 1.7, 0.62, 0.78, P.plankDark, 0.11);
  for (let i = 0; i < 4; i++) m.box([1.88, 0.08, 0.195], [0, 0.78, -0.3 + i * 0.2], top, { bevel: 0.014 });
  m.box([1.7, 0.05, 0.55], [0, 0.24, 0], P.plank);
};
const logs = (m: ModelBuilder, n: number, r: number, y: number): void => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    m.cyl([0.045, 0.06, 0.55], [Math.cos(a) * r, y, Math.sin(a) * r], P.bark, { seg: 7, rz: Math.cos(a) * 0.95, rx: -Math.sin(a) * 0.95 });
  }
};

export const FLOOR_MODELS: Readonly<Record<string, Draw>> = {
  woodfloor: (m) => {
    for (let i = 0; i < 4; i++) m.box([1, 0.06, 0.24], [0, 0, -0.375 + i * 0.25], i % 2 ? P.plank : P.plankPale, { bevel: 0.01 });
  },
  metalfloor: (m) => {
    m.box([0.98, 0.06, 0.98], [0, 0, 0], P.steel, { bevel: 0.015 });
    for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) m.cyl([0.03, 0.03, 0.02], [x, 0.06, z], P.dark, { seg: 6 });
  },
  tilefloor: (m) => {
    for (const x of [-0.25, 0.25]) for (const z of [-0.25, 0.25]) m.box([0.48, 0.06, 0.48], [x, 0, z], x > 0 === z > 0 ? P.concrete : P.brickPale, { bevel: 0.012 });
  },
  rug: (m) => {
    m.box([1, 0.065, 1], [0, 0, 0], P.clothRed, { bevel: 0.01 });
    m.box([0.62, 0.07, 0.62], [0, 0, 0], P.clothCream, { ry: Math.PI / 4, bevel: 0.01 });
    m.box([0.4, 0.075, 0.4], [0, 0, 0], P.clothBlue, { ry: Math.PI / 4, bevel: 0.01 });
  },
  ruinfloor: (m) => {
    for (const x of [-0.25, 0.25])
      for (const z of [-0.25, 0.25])
        if (m.rand(0, 1) > 0.12)
          m.box([0.485, 0.045, 0.485], [x, 0, z], x > 0 === z > 0 ? P.mortar : P.concreteDark, { bevel: 0.01, rx: m.rand(-0.012, 0.012), rz: m.rand(-0.012, 0.012) });
  },
};

export const ROOF_MODELS: Readonly<Record<string, Draw>> = {
  scraproof: (m) => {
    m.corrugated(1.06, 1.12, [0, -0.56, 0], m.rand(0, 1) > 0.5 ? P.rust : P.teal, { rx: HALF - 0.05 });
    if (m.rand(0, 1) > 0.6) m.ring(0.2, 0.09, [0.1, 0.1, 0.1], P.rubber, { rx: HALF, seg: 12 });
  },
  woodroof: (m) => {
    for (let i = 0; i < 4; i++) m.box([1.04, 0.05, 0.29], [0, i % 2 ? 0.02 : 0, -0.375 + i * 0.25], i % 2 ? P.plank : P.plankDark, { rx: 0.09 });
  },
};

export const DEFENSE_MODELS: Readonly<Record<string, Draw>> = {
  spikes: (m) => {
    m.cyl([0.07, 0.07, 0.96], [0, 0.2 - 0.48, 0], P.log, { rz: HALF, seg: 8 });
    for (let i = 0; i < 6; i++) {
      const dir = i % 2 ? 1 : -1;
      const x = -0.4 + i * 0.16;
      m.at(
        [x, 0.24, 0],
        () => {
          m.cyl([0.045, 0.055, 0.8], [0, -0.35, 0], P.plank, { seg: 7 });
          m.cyl([0.002, 0.045, 0.2], [0, 0.45, 0], P.plankPale, { seg: 7 });
        },
        { rx: dir * 0.92, rz: m.rand(-0.12, 0.12) },
      );
    }
    m.ring(0.085, 0.02, [-0.2, 0.2, 0], P.rope, { ry: HALF, seg: 8 });
    m.ring(0.085, 0.02, [0.25, 0.2, 0], P.rope, { ry: HALF, seg: 8 });
  },
  barbedwire: (m) => {
    for (const x of [-0.44, 0.44]) {
      m.at([x, 0, 0], () => {
        for (const a of [0.6, -0.6]) m.box([0.06, 0.85, 0.05], [0, -0.06, 0], P.rust, { rx: a });
      });
    }
    for (let i = 0; i < 7; i++) m.ring(0.26, 0.012, [-0.42 + i * 0.14, 0.3, 0], i % 2 ? P.steel : P.rust, { ry: HALF + m.rand(-0.35, 0.35), seg: 14 });
    for (let i = 0; i < 16; i++) {
      const a = m.rand(0, 6.28);
      m.box([0.07, 0.012, 0.012], [m.rand(-0.42, 0.42), 0.3 + Math.sin(a) * 0.26, Math.cos(a) * 0.26], P.bright, { ry: a, rz: a, bevel: 0.002 });
    }
  },
  mine: (m) => {
    m.cyl([0.25, 0.29, 0.1], [0, 0, 0], P.olive, { seg: 16 });
    m.cyl([0.11, 0.12, 0.05], [0, 0.1, 0], P.rust);
    m.ball(0.03, [0, 0.17, 0], P.lampRed, { seg: 8 });
    for (let i = 0; i < 6; i++) m.box([0.035, 0.035, 0.05], [Math.cos(i * 1.047) * 0.22, 0.09, Math.sin(i * 1.047) * 0.22], P.dark);
  },
  sawtrap: (m) => {
    m.box([0.96, 0.14, 0.96], [0, 0, 0], P.dark);
    m.box([0.98, 0.05, 0.14], [0, 0.13, 0.4], P.mustard);
    m.box([0.98, 0.05, 0.14], [0, 0.13, -0.4], P.mustard);
    m.box([0.8, 0.02, 0.08], [0, 0.145, 0], P.ink);
  },
  sawblade: (m) => {
    sawDisc(m, 0.33);
  },
  turretbase: (m) => {
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.5;
      m.at(
        [0, 0.62, 0],
        () => {
          m.box([0.09, 0.85, 0.09], [0.32, -0.7, 0], P.dark, { rz: 0.62 });
          m.box([0.2, 0.05, 0.16], [0.56, -0.62, 0], P.rust);
        },
        { ry: a },
      );
    }
    m.cyl([0.17, 0.2, 0.18], [0, 0.55, 0], P.mustard, { seg: 14 });
    m.box([0.24, 0.22, 0.2], [0, 0.18, 0], P.olive);
    m.ball(0.025, [0.08, 0.42, 0.1], P.lampRed);
  },
  turrethead: (m) => {
    m.box([0.44, 0.26, 0.3], [0, 0, 0], P.olive);
    m.box([0.2, 0.3, 0.05], [0.2, -0.02, 0.18], P.rust, { rz: 0.1 });
    m.box([0.2, 0.3, 0.05], [0.2, -0.02, -0.18], P.rust, { rz: 0.1 });
    for (const z of [-0.055, 0.055]) {
      m.cyl([0.026, 0.03, 0.58], [0.48, -0.17, z], P.black, { rz: HALF, seg: 8 });
      m.cyl([0.042, 0.042, 0.1], [0.72, 0.07, z], P.steel, { rz: HALF, seg: 8 });
    }
    m.cyl([0.14, 0.14, 0.16], [-0.12, 0.24, 0], P.mustard, { seg: 14 });
    m.ball(0.035, [0.2, 0.29, 0], P.lampRed);
  },
  ballistabase: (m) => {
    legs(m, 0.5, 0.5, 0.35, P.plankDark, 0.1);
    m.box([0.7, 0.1, 0.7], [0, 0.32, 0], P.plank);
    m.cyl([0.09, 0.13, 0.35], [0, 0.42, 0], P.log);
  },
  ballistahead: (m) => {
    m.box([1.05, 0.12, 0.14], [0.05, 0, 0], P.plank);
    for (const s of [-1, 1])
      m.tube(
        [
          [0.42, 0.08, 0],
          [0.36, 0.1, s * 0.3],
          [0.16, 0.12, s * 0.58],
        ],
        0.035,
        P.plankPale,
      );
    m.tube(
      [
        [0.16, 0.12, 0.58],
        [-0.15, 0.13, 0],
        [0.16, 0.12, -0.58],
      ],
      0.009,
      P.rope,
    );
    m.box([0.72, 0.03, 0.03], [0.12, 0.12, 0], P.steel);
    m.cyl([0.002, 0.035, 0.12], [0.54, 0.075, 0], P.bright, { rz: -HALF, seg: 6 });
    m.ring(0.09, 0.018, [-0.4, 0.06, 0.1], P.rust);
  },
  spotlight: (m) => {
    m.box([0.5, 0.08, 0.5], [0, 0, 0], P.rust);
    m.cyl([0.045, 0.06, 2.1], [0, 0.05, 0], P.steel);
    for (let i = 0; i < 4; i++) m.box([0.24, 0.03, 0.03], [0, 0.5 + i * 0.4, 0.05], P.dark);
    m.at(
      [0, 2.2, 0],
      () => {
        m.cyl([0.24, 0.13, 0.28], [0, -0.1, 0], P.mustard, { rx: 1.9 });
        m.cyl([0.21, 0.21, 0.02], [0, -0.02, 0.13], P.white, { rx: 1.9 });
      },
      { rx: 0.2 },
    );
  },
  lure: (m) => {
    m.box([0.5, 0.34, 0.5], [0, 0, 0], P.dark);
    m.cyl([0.05, 0.05, 1.1], [0, 0.3, 0], P.steel);
    for (const r of [0, HALF, Math.PI, -HALF])
      m.at(
        [0, 1.35, 0],
        () => {
          m.cyl([0.06, 0.2, 0.32], [0, -0.16, 0.24], P.red, { rx: -HALF, seg: 14, open: false });
        },
        { ry: r },
      );
    m.ball(0.06, [0, 1.55, 0], P.lampRed);
  },
};

export const POWER_MODELS: Readonly<Record<string, Draw>> = {
  generator: (m) => {
    m.box([1.7, 0.1, 0.72], [0, 0.04, 0], P.dark);
    for (const x of [-0.75, 0.75]) m.cyl([0.13, 0.13, 0.08], [x, 0, 0.4], P.rubber, { rx: HALF });
    m.box([0.72, 0.5, 0.56], [-0.36, 0.14, 0], P.mustard);
    for (let i = 0; i < 6; i++) m.box([0.03, 0.4, 0.6], [-0.62 + i * 0.1, 0.19, 0], P.dark, { bevel: 0.004 });
    m.cyl([0.24, 0.24, 0.6], [0.42, 0.18, 0], P.red, { rz: HALF, seg: 18 });
    m.cyl([0.05, 0.05, 0.12], [0.42, 0.64, 0], P.dark);
    m.cyl([0.14, 0.14, 0.05], [0.05, 0.32, 0.26], P.steel, { rx: HALF });
    m.tube(
      [
        [-0.55, 0.6, -0.15],
        [-0.56, 0.95, -0.15],
        [-0.6, 1.08, -0.2],
      ],
      0.045,
      P.rust,
    );
    m.box([0.26, 0.2, 0.05], [-0.3, 0.44, 0.3], P.cream);
    m.ball(0.03, [-0.36, 0.55, 0.34], P.amber);
    m.ball(0.03, [-0.24, 0.55, 0.34], P.lampRed);
  },
  solar: (m) => {
    for (const x of [-0.7, 0.7]) {
      m.box([0.07, 1.05, 0.07], [x, 0, -0.32], P.steel);
      m.box([0.07, 0.42, 0.07], [x, 0, 0.34], P.steel);
    }
    m.at(
      [0, 0.72, 0],
      () => {
        m.box([1.86, 0.05, 0.98], [0, 0, 0], P.bright);
        for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) m.box([0.285, 0.03, 0.29], [-0.755 + i * 0.302, 0.04, -0.31 + j * 0.31], P.paneDark, { bevel: 0.006 });
        m.box([0.3, 0.02, 0.3], [0.44, 0.066, 0], P.steel, { ry: 0.3 });
      },
      { rx: 0.62 },
    );
  },
  windmillbase: (m) => {
    for (let i = 0; i < 3; i++) m.at([0, 0, 0], () => m.box([0.06, 2.9, 0.06], [0.32, 0, 0], P.rust, { rz: 0.105 }), { ry: i * 2.094 });
    for (const y of [0.8, 1.6, 2.3]) m.ring(0.3 - y * 0.08, 0.018, [0, y, 0], P.steel, { rx: HALF, seg: 6 });
    m.box([0.2, 0.2, 0.42], [0, 2.85, 0], P.mustard);
    m.box([0.03, 0.4, 0.42], [0, 2.8, -0.42], P.red);
  },
  windmillblades: (m) => {
    m.ball(0.09, [0, 0, 0.05], P.dark);
    for (let i = 0; i < 5; i++) m.at([0, 0, 0.04], () => m.box([0.2, 0.82, 0.02], [0.02, 0.06, 0], i % 2 ? P.cream : P.teal, { ry: 0.35 }), { rz: i * 1.2566 });
  },
  batterybank: (m) => {
    m.box([0.86, 0.08, 0.62], [0, 0, 0], P.rust);
    for (let i = 0; i < 3; i++) {
      const x = -0.27 + i * 0.27;
      m.box([0.235, 0.42, 0.42], [x, 0.08, 0], i === 1 ? P.plasticRed : P.plasticBlue);
      m.cyl([0.026, 0.026, 0.06], [x - 0.06, 0.5, 0], P.copper, { seg: 8 });
      m.cyl([0.026, 0.026, 0.06], [x + 0.06, 0.5, 0], P.bright, { seg: 8 });
    }
    m.tube(
      [
        [-0.21, 0.56, 0],
        [-0.1, 0.68, 0.05],
        [-0.06, 0.56, 0],
      ],
      0.014,
      P.plasticRed,
    );
    m.tube(
      [
        [0.06, 0.56, 0],
        [0.14, 0.68, 0.05],
        [0.21, 0.56, 0],
      ],
      0.014,
      P.ink,
    );
    m.ball(0.03, [0.3, 0.35, 0.22], P.phosphor);
  },
  pole: (m) => {
    m.cyl([0.055, 0.085, 2.7], [0, 0, 0], P.log, { seg: 8, bend: 0.008 });
    m.box([0.86, 0.09, 0.08], [0, 2.38, 0], P.plankDark);
    for (const x of [-0.34, 0, 0.34]) {
      m.cyl([0.035, 0.045, 0.1], [x, 2.47, 0], P.cream, { seg: 8 });
      m.cyl([0.02, 0.035, 0.05], [x, 2.57, 0], P.teal, { seg: 8 });
    }
    m.box([0.2, 0.3, 0.14], [0, 1.2, 0.09], P.steel);
  },
};

export const LIVING_MODELS: Readonly<Record<string, Draw>> = {
  campfire: (m) => {
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698;
      m.rock(0.12, [Math.cos(a) * 0.37, 0.05, Math.sin(a) * 0.37], i % 2 ? P.concrete : P.concreteDark);
    }
    m.cyl([0.3, 0.32, 0.03], [0, 0, 0], P.ink);
    logs(m, 6, 0.16, 0);
    m.ball(0.13, [0, 0.08, 0], P.ember, { sy: 0.5 });
    for (const x of [-0.4, 0.4]) m.cyl([0.022, 0.026, 0.95], [x, 0, 0], P.rust, { seg: 6 });
    m.cyl([0.018, 0.018, 0.9], [0, 0.47, 0], P.rust, { rz: HALF, seg: 6 });
    m.cyl([0.13, 0.1, 0.17], [0, 0.55, 0], P.black, { seg: 14 });
    m.ring(0.12, 0.01, [0, 0.74, 0], P.steel, { arc: Math.PI });
  },
  stove: (m) => {
    m.box([0.72, 0.62, 0.62], [0, 0.14, 0], P.black);
    legs(m, 0.56, 0.46, 0.16, P.dark, 0.07);
    m.box([0.8, 0.05, 0.7], [0, 0.76, 0], P.steel);
    m.box([0.34, 0.26, 0.04], [0, 0.3, 0.32], P.rust);
    m.box([0.25, 0.13, 0.05], [0, 0.36, 0.33], P.ember);
    m.cyl([0.075, 0.075, 1.5], [0.18, 0.8, -0.18], P.rust);
    m.cyl([0.13, 0.09, 0.08], [0.18, 2.3, -0.18], P.dark);
    m.cyl([0.12, 0.1, 0.15], [-0.16, 0.81, 0.06], P.red);
    m.cyl([0.13, 0.13, 0.02], [-0.16, 0.96, 0.06], P.steel);
  },
  bedroll: (m) => {
    m.box([1.7, 0.09, 0.72], [0, 0, 0], P.canvas, { bend: 0.012 });
    m.box([1.1, 0.07, 0.76], [0.26, 0.07, 0], P.clothGreen, { bend: 0.018, bevel: 0.03 });
    m.box([0.36, 0.12, 0.5], [-0.62, 0.08, 0], P.clothCream, { bend: 0.02, bevel: 0.05 });
    m.box([0.1, 0.08, 0.77], [0, 0.08, 0], P.clothRed, { bevel: 0.03 });
  },
  bed: (m) => {
    m.box([1.86, 0.2, 0.86], [0, 0.16, 0], P.plankDark);
    m.box([1.76, 0.2, 0.8], [0.02, 0.33, 0], P.clothCream, { bevel: 0.06 });
    m.box([1.12, 0.12, 0.88], [0.3, 0.46, 0], P.clothRed, { bend: 0.016, bevel: 0.05 });
    m.box([0.24, 0.13, 0.89], [-0.2, 0.465, 0], P.clothCream, { bevel: 0.05 });
    m.box([0.38, 0.15, 0.6], [-0.65, 0.5, 0], P.canvas, { bend: 0.015, bevel: 0.06 });
    m.box([0.1, 0.95, 0.94], [-0.92, 0, 0], P.plank);
    m.box([0.1, 0.55, 0.94], [0.93, 0, 0], P.plank);
  },
  raincollector: (m) => {
    m.cyl([0.29, 0.27, 0.72], [0, 0.08, 0], P.plasticBlue, { seg: 16 });
    for (const y of [0.2, 0.62]) m.ring(0.29, 0.02, [0, y, 0], P.steel, { rx: HALF });
    for (const [x, z] of [
      [-0.42, -0.42],
      [0.42, -0.42],
      [-0.42, 0.42],
      [0.42, 0.42],
    ])
      m.cyl([0.028, 0.034, 1.35], [x, 0, z], P.log, { seg: 6 });
    m.cyl([0.64, 0.12, 0.4], [0, 0.86, 0], P.canvas, { seg: 4, ry: Math.PI / 4, open: true });
    m.cyl([0.6, 0.1, 0.36], [0, 0.88, 0], P.clothBlue, { seg: 4, ry: Math.PI / 4 });
    m.cyl([0.03, 0.03, 0.1], [0, 0.2, 0.31], P.brass, { rx: HALF, seg: 8 });
  },
  well: (m) => {
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 9; i++) {
        const a = i * 0.698 + r * 0.35;
        m.box([0.28, 0.2, 0.17], [Math.cos(a) * 0.36, r * 0.2, Math.sin(a) * 0.36], i % 3 ? P.concrete : P.brickPale, { ry: -a + HALF, bend: 0.012 });
      }
    m.cyl([0.3, 0.3, 0.05], [0, 0.4, 0], P.paneDark);
    m.cyl([0.06, 0.07, 0.8], [0, 0.5, 0], P.red);
    m.cyl([0.08, 0.08, 0.1], [0, 1.25, 0], P.dark);
    m.tube(
      [
        [0, 1.05, 0.04],
        [0, 1.06, 0.24],
        [0, 0.94, 0.3],
      ],
      0.034,
      P.red,
    );
    m.box([0.05, 0.05, 0.62], [0, 1.32, -0.2], P.steel, { rx: 0.45 });
  },
  purifier: (m) => {
    m.box([0.84, 0.12, 0.6], [0, 0, 0], P.dark);
    m.cyl([0.17, 0.17, 0.85], [-0.2, 0.12, 0], P.teal, { seg: 16 });
    m.ball(0.17, [-0.2, 0.97, 0], P.teal, { sy: 0.5 });
    m.cyl([0.14, 0.14, 0.6], [0.22, 0.12, 0], P.pane, { seg: 16 });
    m.cyl([0.155, 0.155, 0.06], [0.22, 0.72, 0], P.steel);
    m.tube(
      [
        [-0.2, 1.02, 0],
        [-0.05, 1.2, 0],
        [0.18, 1.1, 0],
        [0.22, 0.76, 0],
      ],
      0.03,
      P.copper,
    );
    m.cyl([0.07, 0.07, 0.03], [-0.2, 0.6, 0.17], P.cream, { rx: HALF });
    m.ball(0.03, [0.02, 0.2, 0.31], P.cyan);
  },
  planter: (m) => {
    for (const z of [-0.42, 0.42]) m.box([1.92, 0.3, 0.08], [0, 0, z], P.plank, { rz: m.rand(-0.01, 0.01) });
    for (const x of [-0.92, 0.92]) m.box([0.08, 0.3, 0.84], [x, 0, 0], P.plankDark);
    for (const [x, z] of [
      [-0.94, -0.44],
      [0.94, -0.44],
      [-0.94, 0.44],
      [0.94, 0.44],
    ])
      m.box([0.1, 0.36, 0.1], [x, 0, z], P.plankDark);
    m.box([1.8, 0.24, 0.8], [0, 0, 0], P.soil, { bevel: 0.05 });
  },
  crop: (m) => {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047;
      m.box([0.055, 0.26, 0.012], [Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05], i % 2 ? P.green : P.greenDark, {
        rz: -Math.cos(a) * 0.55,
        rx: Math.sin(a) * 0.55,
        bevel: 0.004,
      });
    }
    m.ball(0.055, [0.02, 0.07, 0.02], P.plasticRed, { seg: 8 });
    m.ball(0.045, [-0.06, 0.11, 0.05], P.plasticRed, { seg: 8 });
  },
  crate: (m) => {
    m.box([0.76, 0.6, 0.76], [0, 0.03, 0], P.plankDark);
    for (const y of [0.04, 0.24, 0.44]) for (const z of [-0.39, 0.39]) m.box([0.8, 0.17, 0.04], [0, y, z], P.plankPale, { bevel: 0.01 });
    for (const y of [0.04, 0.24, 0.44]) for (const x of [-0.39, 0.39]) m.box([0.04, 0.17, 0.76], [x, y, 0], P.plankPale, { bevel: 0.01 });
    for (const x of [-0.38, 0.38]) for (const z of [-0.4, 0.4]) m.box([0.1, 0.66, 0.06], [x, 0, z], P.plank);
    m.box([0.84, 0.06, 0.84], [0, 0.63, 0], P.plank);
    m.box([0.2, 0.12, 0.03], [0, 0.5, 0.43], P.steel);
  },
  locker: (m) => {
    m.box([0.84, 1.75, 0.56], [0, 0.05, -0.12], P.teal);
    for (const x of [-0.21, 0.21]) {
      m.box([0.39, 1.64, 0.04], [x, 0.1, 0.18], P.teal);
      for (let i = 0; i < 4; i++) m.box([0.24, 0.025, 0.02], [x, 1.4 + i * 0.06, 0.205], P.ink, { bevel: 0.002 });
      m.box([0.03, 0.16, 0.03], [x + (x > 0 ? -0.13 : 0.13), 0.9, 0.215], P.bright);
    }
    m.box([0.3, 0.2, 0.3], [-0.18, 1.8, -0.12], P.canvas);
  },
};

export const WORK_MODELS: Readonly<Record<string, Draw>> = {
  workbench: (m) => {
    bench(m, P.plankPale);
    m.box([1.8, 0.7, 0.05], [0, 0.88, -0.4], P.plankDark);
    m.box([0.3, 0.05, 0.05], [-0.55, 1.35, -0.35], P.steel);
    m.box([0.05, 0.36, 0.04], [-0.55, 1.05, -0.35], P.plankPale);
    m.box([0.05, 0.4, 0.03], [-0.2, 1.05, -0.35], P.bright, { rz: 0.4 });
    m.ring(0.09, 0.02, [0.12, 1.28, -0.35], P.rope);
    m.shape(
      [
        [0, 0],
        [0.5, 0.05],
        [0.5, 0.12],
        [0, 0.16],
      ],
      0.012,
      [0.32, 1.15, -0.35],
      P.bright,
    );
    m.box([0.26, 0.1, 0.18], [0.68, 0.86, 0.12], P.blue);
    m.box([0.07, 0.13, 0.2], [0.58, 0.96, 0.12], P.blue);
    m.box([0.07, 0.13, 0.2], [0.78, 0.96, 0.12], P.blue);
    m.cyl([0.015, 0.015, 0.3], [0.75, 0.87, 0.28], P.bright, { rx: HALF, seg: 6 });
    m.box([0.3, 0.16, 0.18], [-0.6, 0.86, 0.1], P.red);
    m.ring(0.07, 0.012, [-0.6, 1.02, 0.1], P.dark, { arc: Math.PI });
    m.box([0.4, 0.03, 0.12], [0.05, 0.86, 0.12], P.plank, { ry: 0.3 });
    m.box([0.5, 0.22, 0.4], [0.45, 0.28, 0], P.rust);
  },
  forge: (m) => {
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 4; i++) m.box([0.28, 0.18, 0.86], [-0.72 + i * 0.29 + (r % 2) * 0.05, r * 0.185, 0], (i + r) % 3 ? P.brick : P.brickPale, { bend: 0.006 });
    m.box([0.8, 0.06, 0.6], [-0.28, 0.74, 0], P.ink);
    for (let i = 0; i < 9; i++) m.rock(0.09, [-0.28 + m.rand(-0.3, 0.3), 0.8, m.rand(-0.2, 0.2)], i % 2 ? P.ember : P.ink);
    m.cyl([0.14, 0.42, 0.55], [-0.28, 1.45, -0.1], P.rust, { seg: 8 });
    m.cyl([0.12, 0.12, 0.9], [-0.28, 1.95, -0.1], P.dark);
    for (const x of [-0.72, 0.16]) m.box([0.06, 0.75, 0.06], [x, 0.74, -0.38], P.dark);
    m.cyl([0.18, 0.2, 0.38], [0.68, 0, 0.05], P.log);
    m.box([0.2, 0.1, 0.18], [0.68, 0.38, 0.05], P.dark);
    m.box([0.46, 0.13, 0.17], [0.68, 0.48, 0.05], P.steel);
    m.cyl([0.005, 0.07, 0.2], [0.98, 0.45, 0.05], P.steel, { rz: -HALF, seg: 8 });
  },
  ebench: (m) => {
    bench(m, P.cream);
    m.box([0.5, 0.4, 0.36], [-0.6, 0.86, -0.12], P.plasticGrey);
    m.box([0.36, 0.26, 0.03], [-0.63, 0.93, 0.07], P.phosphor);
    m.box([0.4, 0.24, 0.3], [-0.02, 0.86, -0.16], P.teal);
    for (let i = 0; i < 3; i++) m.cyl([0.03, 0.03, 0.03], [-0.13 + i * 0.11, 0.94, 0], P.black, { rx: HALF, seg: 8 });
    m.box([0.32, 0.02, 0.24], [0.52, 0.86, 0.1], P.greenDark);
    for (let i = 0; i < 6; i++) m.box([0.05, 0.03, 0.04], [0.42 + (i % 3) * 0.09, 0.88, 0.05 + Math.floor(i / 3) * 0.09], i % 2 ? P.ink : P.copper);
    m.tube(
      [
        [0.8, 0.86, -0.25],
        [0.82, 1.35, -0.25],
        [0.65, 1.5, -0.05],
        [0.55, 1.4, 0.05],
      ],
      0.018,
      P.dark,
    );
    m.cyl([0.04, 0.1, 0.12], [0.54, 1.29, 0.06], P.red);
    m.ball(0.045, [0.54, 1.3, 0.06], P.warm);
    m.box([0.55, 0.34, 0.4], [0.4, 0.28, 0], P.plankDark);
  },
  chembench: (m) => {
    bench(m, P.steel);
    m.ball(0.14, [-0.55, 1.06, 0], P.pane);
    m.cyl([0.035, 0.04, 0.18], [-0.55, 1.15, 0], P.pane);
    m.ring(0.1, 0.012, [-0.55, 0.94, 0], P.dark, { rx: HALF });
    m.cyl([0.05, 0.05, 0.06], [-0.55, 0.86, 0], P.ember);
    m.tube(
      [
        [-0.55, 1.32, 0],
        [-0.4, 1.48, 0],
        [-0.18, 1.3, 0],
        [-0.1, 1.05, 0],
      ],
      0.016,
      P.copper,
    );
    m.cyl([0.03, 0.12, 0.24], [-0.08, 0.86, 0], P.bottle);
    m.ring(0.1, 0.015, [0.25, 1.05, -0.1], P.copper, { rx: HALF });
    m.ring(0.1, 0.015, [0.25, 1.12, -0.1], P.copper, { rx: HALF });
    m.cyl([0.13, 0.13, 0.45], [0.25, 0.86, -0.1], P.copper);
    m.ball(0.13, [0.25, 1.31, -0.1], P.copper, { sy: 0.7 });
    bottle(m, 0.55, 0.86, 0.1, P.bottleBrown, 1.4);
    bottle(m, 0.7, 0.86, -0.05, P.bottle, 1.6);
    bottle(m, 0.82, 0.86, 0.14, P.pane, 1.3);
  },
};

export const LEISURE_MODELS: Readonly<Record<string, Draw>> = {
  radio: (m) => {
    m.box([0.6, 0.42, 0.44], [0, 0, 0], P.plankDark);
    m.box([0.7, 0.05, 0.52], [0, 0.42, 0], P.plank);
    m.box([0.62, 0.38, 0.26], [0, 0.47, 0], P.red);
    m.cyl([0.12, 0.12, 0.03], [-0.16, 0.54, 0.13], P.black, { rx: HALF, seg: 18 });
    m.cyl([0.085, 0.085, 0.035], [-0.16, 0.575, 0.133], P.steel, { rx: HALF, seg: 18 });
    m.box([0.24, 0.09, 0.02], [0.15, 0.7, 0.135], P.warm);
    m.cyl([0.035, 0.035, 0.05], [0.09, 0.56, 0.14], P.brass, { rx: HALF, seg: 10 });
    m.cyl([0.035, 0.035, 0.05], [0.21, 0.56, 0.14], P.brass, { rx: HALF, seg: 10 });
    m.cyl([0.008, 0.012, 0.75], [0.26, 0.84, -0.06], P.bright, { rz: -0.35, seg: 5 });
    m.tube(
      [
        [-0.22, 0.85, 0],
        [0, 0.95, 0],
        [0.22, 0.85, 0],
      ],
      0.018,
      P.dark,
    );
  },
  computer: (m) => {
    legs(m, 0.76, 0.62, 0.55, P.plankDark, 0.07);
    m.box([0.94, 0.06, 0.82], [0, 0.55, 0], P.plank);
    m.box([0.56, 0.1, 0.42], [-0.08, 0.61, -0.14], P.plasticGrey);
    m.box([0.52, 0.42, 0.4], [-0.08, 0.72, -0.16], P.plasticGrey, { bevel: 0.04 });
    m.box([0.4, 0.29, 0.03], [-0.08, 0.79, 0.04], P.phosphor, { bevel: 0.012 });
    m.box([0.5, 0.035, 0.17], [-0.08, 0.61, 0.24], P.cream);
    for (let r = 0; r < 3; r++) m.box([0.44, 0.02, 0.035], [-0.08, 0.64, 0.19 + r * 0.048], P.dark, { bevel: 0.004 });
    m.cyl([0.045, 0.04, 0.1], [0.34, 0.61, 0.18], P.red);
    m.box([0.18, 0.34, 0.36], [0.33, 0.61, -0.18], P.dark);
    m.ball(0.018, [0.33, 0.86, 0.01], P.lampRed);
  },
  arcade: (m) => {
    m.shape(
      [
        [-0.36, 0],
        [0.36, 0],
        [0.36, 0.72],
        [0.42, 0.86],
        [0.14, 1],
        [0.02, 1.46],
        [0.3, 1.58],
        [0.3, 1.86],
        [-0.36, 1.86],
      ],
      0.72,
      [0, 0, 0],
      P.plankDark,
      { ry: -HALF },
    );
    for (const x of [-0.37, 0.37])
      m.shape(
        [
          [-0.38, 0],
          [0.38, 0],
          [0.38, 0.72],
          [0.45, 0.88],
          [0.16, 1.02],
          [0.05, 1.45],
          [0.34, 1.57],
          [0.34, 1.9],
          [-0.38, 1.9],
        ],
        0.04,
        [x, 0, 0],
        P.red,
        { ry: -HALF },
      );
    m.box([0.56, 0.42, 0.03], [0, 1.02, 0.1], P.cyan, { rx: -0.26 });
    m.box([0.62, 0.22, 0.03], [0, 1.61, 0.31], P.pink);
    m.cyl([0.012, 0.012, 0.12], [-0.16, 0.9, 0.3], P.dark, { seg: 6 });
    m.ball(0.035, [-0.16, 1.03, 0.3], P.plasticRed);
    for (let i = 0; i < 3; i++) m.cyl([0.028, 0.028, 0.03], [0.04 + i * 0.09, 0.92, 0.27], P.amber, { seg: 10 });
    m.box([0.14, 0.18, 0.02], [0, 0.35, 0.37], P.steel);
    m.ball(0.012, [0, 0.45, 0.385], P.lampRed);
  },
  guitar: (m) => {
    m.at(
      [0, 0.05, 0],
      () => {
        m.ball(0.24, [0, 0.24, 0], P.mustard, { sz: 0.28 });
        m.ball(0.18, [0, 0.52, 0], P.mustard, { sz: 0.34 });
        m.cyl([0.075, 0.075, 0.02], [0, 0.42, 0.062], P.ink, { rx: HALF });
        m.box([0.065, 0.66, 0.04], [0, 0.6, 0.02], P.plankDark);
        m.box([0.11, 0.17, 0.035], [0, 1.26, 0.02], P.plank);
        m.box([0.12, 0.03, 0.03], [0, 0.2, 0.07], P.plankDark);
        for (let i = 0; i < 4; i++) m.box([0.004, 1.05, 0.004], [-0.021 + i * 0.014, 0.22, 0.075], P.bright, { bevel: 0.0005 });
      },
      { rx: -0.24 },
    );
    for (const x of [-0.14, 0.14]) m.box([0.035, 0.6, 0.035], [x, 0, -0.2], P.dark, { rx: 0.25 });
    m.box([0.36, 0.035, 0.22], [0, 0, 0.02], P.dark);
  },
  couch: (m) => {
    m.box([1.8, 0.28, 0.78], [0, 0.1, 0], P.clothBlue, { bevel: 0.05 });
    m.box([1.8, 0.62, 0.2], [0, 0.3, -0.34], P.clothBlue, { bevel: 0.07, rx: -0.1 });
    for (const x of [-0.86, 0.86]) m.box([0.2, 0.52, 0.82], [x, 0.08, 0], P.clothBlue, { bevel: 0.07 });
    for (const x of [-0.39, 0.39]) m.box([0.74, 0.16, 0.58], [x, 0.36, 0.06], P.clothBlue, { bevel: 0.055, bend: 0.01 });
    m.box([0.32, 0.3, 0.12], [-0.55, 0.52, -0.1], P.clothRed, { rx: -0.3, rz: 0.2, bevel: 0.05 });
    m.box([0.5, 0.04, 0.62], [0.55, 0.52, 0], P.clothCream, { bend: 0.02 });
    m.box([0.22, 0.03, 0.2], [0.2, 0.5, 0.25], P.steel, { ry: 0.4 });
  },
  bookshelf: (m) => {
    for (const x of [-0.44, 0.44]) m.box([0.06, 1.7, 0.36], [x, 0, -0.14], P.plankDark);
    m.box([0.9, 1.7, 0.04], [0, 0, -0.31], P.plank);
    const covers = [P.clothRed, P.clothBlue, P.clothGreen, P.clothCream, P.canvas, P.clothDark];
    for (let r = 0; r < 4; r++) {
      const y = 0.08 + r * 0.42;
      m.box([0.86, 0.05, 0.34], [0, y, -0.14], P.plank);
      let x = -0.38;
      while (x < 0.32) {
        const w = m.rand(0.045, 0.09);
        if (m.rand(0, 1) > 0.12)
          m.box([w, m.rand(0.22, 0.32), 0.22], [x + w / 2, y + 0.05, -0.12], covers[Math.floor(m.rand(0, 6))], { bevel: 0.006, rz: m.rand(-0.05, 0.05) });
        x += w + 0.008;
      }
    }
    m.ball(0.09, [0.2, 1.84, -0.12], P.teal);
    m.box([0.92, 0.05, 0.38], [0, 1.7, -0.14], P.plankDark);
  },
  punchbag: (m) => {
    m.box([0.8, 0.08, 0.7], [0, 0, 0], P.dark);
    m.box([0.08, 1.95, 0.08], [0, 0, -0.3], P.rust);
    m.box([0.08, 0.08, 0.5], [0, 1.9, -0.08], P.rust);
    m.cyl([0.012, 0.012, 0.25], [0, 1.68, 0.12], P.steel, { seg: 5 });
    m.cyl([0.17, 0.19, 0.95], [0, 0.72, 0.12], P.clothRed, { seg: 14, bend: 0.01 });
    m.ring(0.18, 0.022, [0, 1, 0.12], P.clothCream, { rx: HALF });
    m.ring(0.18, 0.022, [0, 1.4, 0.12], P.clothCream, { rx: HALF });
  },
  dartboard: (m) => {
    m.box([0.7, 1.7, 0.05], [0, 0, -0.3], P.plank);
    for (const x of [-0.28, 0.28]) m.box([0.07, 1.8, 0.07], [x, 0, -0.36], P.plankDark, { rx: -0.06 });
    const rings: [number, Surface][] = [
      [0.26, P.ink],
      [0.22, P.clothCream],
      [0.15, P.clothRed],
      [0.1, P.clothCream],
      [0.04, P.clothRed],
    ];
    rings.forEach(([r, s], i) => m.cyl([r, r, 0.03], [0, 1.25, -0.26 + i * 0.008], s, { rx: HALF, seg: 20 }));
    for (const [x, y] of [
      [0.05, 1.3],
      [-0.1, 1.2],
    ])
      m.cyl([0.006, 0.006, 0.16], [x, y - 0.03, -0.14], P.brass, { rx: HALF, seg: 5 });
  },
  bbq: (m) => {
    m.cyl([0.38, 0.16, 0.26], [0, 0.56, 0], P.black, { seg: 18 });
    m.cyl([0.36, 0.36, 0.02], [0, 0.8, 0], P.ember, { seg: 18 });
    for (let i = 0; i < 7; i++) m.box([0.7 - Math.abs(i - 3) * 0.1, 0.014, 0.018], [0, 0.84, -0.27 + i * 0.09], P.bright, { bevel: 0.003 });
    for (let i = 0; i < 3; i++) m.at([0, 0, 0], () => m.box([0.05, 0.68, 0.05], [0.2, 0, 0], P.rust, { rz: -0.25 }), { ry: i * 2.094 });
    m.box([0.18, 0.05, 0.12], [-0.1, 0.86, 0.05], P.brick, { bevel: 0.02 });
    m.box([0.16, 0.05, 0.1], [0.13, 0.86, -0.08], P.brick, { bevel: 0.02 });
  },
  telescope: (m) => {
    for (let i = 0; i < 3; i++) m.at([0, 1.02, 0], () => m.box([0.045, 1.12, 0.045], [0.24, -1.05, 0], P.plankDark, { rz: 0.42 }), { ry: i * 2.094 + 0.5 });
    m.at(
      [0, 1.1, 0],
      () => {
        m.cyl([0.085, 0.085, 0.75], [0, -0.25, 0], P.brass, { seg: 16 });
        m.cyl([0.1, 0.1, 0.1], [0, 0.46, 0], P.dark, { seg: 16 });
        m.cyl([0.05, 0.05, 0.2], [0, -0.42, 0], P.dark);
        m.cyl([0.085, 0.085, 0.01], [0, 0.56, 0], P.pane);
      },
      { rx: 0.95 },
    );
  },
  hottub: (m) => {
    for (let i = 0; i < 16; i++) {
      const a = i * 0.3927;
      m.ring(0.21, 0.1, [Math.cos(a) * 0.78, 0.22, Math.sin(a) * 0.78], P.rubber, { ry: -a, seg: 10 });
      m.ring(0.2, 0.09, [Math.cos(a) * 0.76, 0.5, Math.sin(a) * 0.76], P.rubber, { ry: -a, seg: 10 });
    }
    m.cyl([0.72, 0.72, 0.5], [0, 0.02, 0], P.canvas, { seg: 24 });
    m.cyl([0.7, 0.7, 0.02], [0, 0.53, 0], P.cyan, { seg: 24 });
    m.box([0.4, 0.5, 0.3], [0.76, 0, -0.78], P.mustard);
    m.tube(
      [
        [0.7, 0.4, -0.7],
        [0.62, 0.9, -0.62],
        [0.42, 0.75, -0.42],
      ],
      0.045,
      P.copper,
    );
    m.box([0.5, 0.22, 0.26], [-0.7, 0, 0.88], P.plank, { ry: 0.6 });
    m.ball(0.07, [0.25, 0.58, 0.2], P.mustard);
    m.ball(0.045, [0.3, 0.65, 0.23], P.mustard);
  },
};

export const DECOR_MODELS: Readonly<Record<string, Draw>> = {
  lamp: (m) => {
    m.cyl([0.17, 0.2, 0.05], [0, 0, 0], P.dark);
    m.tube(
      [
        [0, 0.03, 0],
        [0.02, 0.8, 0],
        [-0.02, 1.5, 0],
      ],
      0.022,
      P.brass,
    );
    m.cyl([0.13, 0.26, 0.28], [0, 1.45, 0], P.clothCream, { seg: 16, open: true });
    m.ball(0.1, [0, 1.56, 0], P.warm);
    m.cyl([0.135, 0.265, 0.03], [0, 1.44, 0], P.rust, { seg: 16, open: true });
  },
  firebarrel: (m) => {
    m.cyl([0.29, 0.28, 0.82], [0, 0, 0], P.rust, { seg: 18, open: true });
    m.cyl([0.27, 0.27, 0.7], [0, 0.02, 0], P.ink, { seg: 18 });
    for (const y of [0.02, 0.3, 0.56, 0.82]) m.ring(0.29, 0.02, [0, y, 0], P.rust, { rx: HALF, seg: 18 });
    for (let i = 0; i < 5; i++) m.box([0.07, 0.4, 0.07], [m.rand(-0.12, 0.12), 0.55, m.rand(-0.12, 0.12)], P.bark, { rx: m.rand(-0.5, 0.5), rz: m.rand(-0.5, 0.5) });
    m.ball(0.2, [0, 0.72, 0], P.ember, { sy: 0.4 });
    for (let i = 0; i < 6; i++) m.box([0.06, 0.09, 0.03], [Math.cos(i * 1.047) * 0.285, 0.38, Math.sin(i * 1.047) * 0.285], P.ember, { ry: -i * 1.047 + HALF });
  },
  stringlights: (m) => {
    for (const x of [-0.47, 0.47]) m.cyl([0.022, 0.03, 1.95], [x, 0, 0], P.log, { seg: 6 });
    m.tube(
      [
        [-0.47, 1.92, 0],
        [-0.2, 1.72, 0],
        [0.2, 1.72, 0],
        [0.47, 1.92, 0],
      ],
      0.009,
      P.ink,
    );
    const bulbs = [P.warm, P.lampRed, P.amber, P.phosphor, P.warm];
    [-0.36, -0.18, 0, 0.18, 0.36].forEach((x, i) => m.ball(0.042, [x, 1.68 + Math.abs(x) * 0.36, 0], bulbs[i], { seg: 8 }));
  },
  neon: (m) => {
    for (const x of [-0.32, 0.32]) m.box([0.05, 1.8, 0.05], [x, 0, -0.08], P.dark);
    m.box([0.9, 0.66, 0.06], [0, 1.05, -0.05], P.black);
    m.tube(
      [
        [-0.34, 1.2, 0.02],
        [-0.34, 1.56, 0.02],
        [-0.33, 1.57, 0.02],
      ],
      0.02,
      P.pink,
    );
    m.tube(
      [
        [-0.34, 1.2, 0.02],
        [-0.14, 1.2, 0.02],
      ],
      0.02,
      P.pink,
    );
    m.ring(0.12, 0.02, [0.04, 1.4, 0.02], P.cyan, { seg: 16 });
    m.tube(
      [
        [0.24, 1.6, 0.02],
        [0.32, 1.42, 0.02],
        [0.24, 1.36, 0.02],
        [0.34, 1.16, 0.02],
      ],
      0.02,
      P.amber,
    );
  },
  table: (m) => {
    m.cyl([0.42, 0.42, 0.07], [0, 0.6, 0], P.plankPale, { seg: 18 });
    m.ring(0.42, 0.025, [0, 0.635, 0], P.rust, { rx: HALF, seg: 18 });
    m.cyl([0.13, 0.13, 0.6], [0, 0, 0], P.log);
    m.cyl([0.26, 0.3, 0.06], [0, 0, 0], P.plankDark);
    bottle(m, 0.14, 0.67, -0.08, P.bottle, 1.3);
    m.cyl([0.04, 0.035, 0.08], [-0.12, 0.67, 0.1], P.red);
    m.box([0.18, 0.008, 0.13], [-0.05, 0.67, -0.14], P.paper, { ry: 0.5, bevel: 0.001 });
  },
  chair: (m) => {
    legs(m, 0.38, 0.38, 0.4, P.steel, 0.045);
    m.box([0.48, 0.06, 0.48], [0, 0.4, 0], P.plankPale);
    for (const x of [-0.2, 0.2]) m.box([0.045, 0.5, 0.045], [x, 0.42, -0.21], P.steel, { rx: -0.1 });
    for (const y of [0.6, 0.76]) m.box([0.46, 0.1, 0.04], [0, y, -0.235], P.plank, { rx: -0.1 });
  },
  pottedplant: (m) => {
    m.cyl([0.21, 0.15, 0.3], [0, 0, 0], P.brickPale, { seg: 14 });
    m.cyl([0.19, 0.19, 0.02], [0, 0.29, 0], P.soil);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4;
      const tilt = 0.25 + (i % 4) * 0.22;
      m.at(
        [0, 0.3, 0],
        () =>
          m.shape(
            [
              [0, 0],
              [0.06, 0.2],
              [0.035, 0.42],
              [0, 0.55],
              [-0.035, 0.42],
              [-0.06, 0.2],
            ],
            0.006,
            [0, 0, 0],
            i % 3 ? P.green : P.greenDark,
          ),
        { rx: Math.cos(a) * tilt, ry: a, rz: Math.sin(a) * tilt },
      );
    }
  },
  flag: (m) => {
    m.cyl([0.025, 0.04, 2.6], [0, 0, 0], P.log, { seg: 7 });
    m.ball(0.05, [0, 2.62, 0], P.brass);
    for (let i = 0; i < 6; i++)
      m.box([0.17, 0.52 - i * 0.02, 0.018], [0.1 + i * 0.155, 2 - i * 0.012, Math.sin(i * 1.2) * 0.05], P.clothRed, { ry: Math.cos(i * 1.2) * 0.35, bevel: 0.003 });
    m.ring(0.12, 0.025, [0.46, 2.26, 0.04], P.clothCream);
  },
  throne: (m) => {
    m.box([0.84, 0.12, 0.84], [0, 0, 0], P.concreteDark);
    m.box([0.62, 0.36, 0.56], [0, 0.12, 0.02], P.dark);
    m.box([0.56, 0.1, 0.52], [0, 0.48, 0.04], P.clothRed, { bevel: 0.04 });
    m.box([0.6, 0.86, 0.09], [0, 0.48, -0.26], P.rust);
    m.box([0.4, 0.56, 0.05], [0, 0.62, -0.2], P.clothRed, { bevel: 0.025 });
    for (const x of [-0.35, 0.35]) {
      m.box([0.1, 0.09, 0.56], [x, 0.7, 0], P.steel);
      m.box([0.08, 0.24, 0.08], [x, 0.48, 0.22], P.dark);
      m.ball(0.065, [x, 0.77, 0.27], P.brass);
    }
    m.ring(0.13, 0.035, [0, 1.42, -0.26], P.brass);
    // Blades fanned out behind the back.
    for (let i = -3; i <= 3; i++) {
      m.at([i * 0.09, 1.2, -0.3], () => m.shape([[-0.045, 0], [0.045, 0], [0.03, 0.46 - Math.abs(i) * 0.05], [0, 0.58 - Math.abs(i) * 0.05], [-0.03, 0.46 - Math.abs(i) * 0.05]], 0.02, [0, 0, 0], i % 2 ? P.bright : P.steel), { rz: -i * 0.24 });
    }
  },
  discoball: (m) => {
    m.cyl([0.2, 0.28, 0.06], [0, 0, 0], P.dark, { seg: 16 });
    m.cyl([0.025, 0.03, 2.1], [0, 0.05, -0.16], P.steel, { seg: 8 });
    m.box([0.04, 0.04, 0.26], [0, 2.12, -0.05], P.steel);
    m.cyl([0.008, 0.008, 0.12], [0, 2.01, 0.04], P.dark, { seg: 5 });
    m.ball(0.25, [0, 1.76, 0.04], P.dark, { seg: 16 });
    const tiles = [P.bright, glow(0xfff0d0, 0.9), P.bright, glow(0x46d6ff, 0.8), P.bright, glow(0xff3d7a, 0.9), P.steel];
    for (let row = 1; row < 9; row++) {
      const tilt = (row / 9) * Math.PI;
      const n = Math.max(5, Math.round(Math.sin(tilt) * 20));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const out = Math.sin(tilt) * 0.262;
        m.at([Math.sin(a) * out, 1.76 + Math.cos(tilt) * 0.262, 0.04 + Math.cos(a) * out], () => m.box([0.07, 0.075, 0.012], [0, -0.0375, 0], tiles[Math.floor(m.rand(0, tiles.length))], { bevel: 0.003 }), { ry: a, rx: tilt - HALF });
      }
    }
  },
  aquarium: (m) => {
    legs(m, 1.5, 0.56, 0.5, P.plankDark, 0.1);
    m.box([1.72, 0.09, 0.74], [0, 0.5, 0], P.plank);
    m.box([1.56, 0.09, 0.58], [0, 0.6, 0], P.sand, { bevel: 0.01 });
    // An open tank: glass only behind and at the sides, so that you can look in from the front and from above.
    m.box([1.56, 0.6, 0.02], [0, 0.6, -0.29], glow(0x2f9fc4, 0.45), { bevel: 0.004 });
    for (const x of [-0.79, 0.79]) m.box([0.02, 0.6, 0.58], [x, 0.6, 0], P.pane, { bevel: 0.004 });
    for (const x of [-0.79, 0.79]) for (const z of [-0.29, 0.29]) m.box([0.045, 0.66, 0.045], [x, 0.58, z], P.dark);
    for (const z of [-0.29, 0.29]) m.box([1.62, 0.045, 0.045], [0, 1.22, z], P.dark);
    m.box([1.3, 0.05, 0.1], [0, 1.25, -0.24], glow(0x8fe6ff, 1.1));
    m.rock(0.13, [-0.46, 0.72, -0.06], P.concrete);
    m.rock(0.09, [-0.28, 0.7, 0.08], P.concreteDark);
    for (let i = 0; i < 9; i++) m.at([0.2 + (i % 5) * 0.1, 0.68, -0.16 + (i % 3) * 0.09], () => m.shape([[0, 0], [0.028, 0.14], [0.012, 0.32 + (i % 3) * 0.05], [-0.018, 0.14]], 0.008, [0, 0, 0], i % 2 ? P.green : P.greenDark), { rz: m.rand(-0.2, 0.2), ry: i });
    const fish = (x: number, y: number, z: number, ry: number): void => {
      m.at([x, y, z], () => {
        m.ball(0.075, [0, 0, 0], glow(0xff7a1e, 0.9), { sy: 0.75, sz: 0.5 });
        m.shape([[0, 0], [-0.1, 0.06], [-0.075, 0], [-0.1, -0.06]], 0.012, [-0.055, 0, 0], glow(0xffa040, 0.9));
        for (const side of [-1, 1]) m.ball(0.012, [0.045, 0.015, side * 0.03], P.ink, { seg: 6 });
      }, { ry });
    };
    fish(-0.1, 1.02, 0.06, 0.3);
    fish(0.42, 0.92, 0.12, 2.7);
  },
  phoenix: (m) => {
    m.cyl([0.3, 0.38, 0.3], [0, 0, 0], P.concreteDark, { seg: 8 });
    m.cyl([0.05, 0.07, 0.5], [0, 0.28, 0], P.dark, { seg: 8 });
    // Chest, neck and head, leaning forward.
    m.ball(0.2, [0, 0.94, 0], P.rust, { sy: 1.35, sz: 0.95 });
    m.box([0.24, 0.3, 0.05], [0, 0.78, 0.17], P.copper, { rx: -0.2 });
    m.tube([[0, 1.08, 0.04], [0, 1.28, 0.12], [0, 1.44, 0.1], [0, 1.54, 0.16]], 0.065, P.copper);
    m.ball(0.095, [0, 1.56, 0.17], P.brass);
    m.cyl([0.002, 0.045, 0.17], [0, 1.47, 0.32], P.dark, { seg: 7, rx: HALF + 0.35 });
    for (const x of [-0.055, 0.055]) m.ball(0.022, [x, 1.59, 0.235], P.ember);
    for (let i = -1; i <= 1; i++) m.at([i * 0.03, 1.62, 0.1], () => m.shape([[-0.02, 0], [0.02, 0], [0, 0.24]], 0.012, [0, 0, 0], P.amber), { rz: -i * 0.4, rx: -0.5 });
    const feathers = [P.red, P.rust, P.mustard, P.copper, P.red, P.brass, P.rust];
    for (const side of [-1, 1]) {
      feathers.forEach((tint, i) => {
        const long = 0.86 - i * 0.075;
        m.at([side * 0.15, 1.12 - i * 0.045, -0.04 - i * 0.012], () => m.shape([[-0.05, 0], [0.05, 0], [0.075, long * 0.7], [0, long], [-0.06, long * 0.7]], 0.018, [0, 0, 0], tint), { rz: -side * (0.32 + i * 0.27), ry: side * 0.2 });
        if (i % 2 === 0) m.at([side * 0.15, 1.12 - i * 0.045, -0.015], () => m.shape([[-0.018, long * 0.45], [0.018, long * 0.45], [0, long * 0.86]], 0.012, [0, 0, 0], P.ember), { rz: -side * (0.32 + i * 0.27), ry: side * 0.2 });
      });
    }
    // The tail falls in flames behind the pedestal.
    for (let i = -2; i <= 2; i++) m.at([i * 0.05, 0.86, -0.12], () => m.shape([[-0.04, 0], [0.04, 0], [0.06, -0.42], [0, -0.68 + Math.abs(i) * 0.08], [-0.06, -0.42]], 0.016, [0, 0, 0], i % 2 ? P.ember : P.red), { rz: i * 0.2, rx: 0.42 });
  },
  gnome: (m) => {
    m.cyl([0.13, 0.19, 0.3], [0, 0, 0], P.blue, { seg: 12 });
    m.ball(0.11, [0, 0.39, 0], P.brickPale);
    m.cyl([0.004, 0.13, 0.3], [0, 0.44, 0], P.red, { seg: 12, rz: 0.1 });
    m.cyl([0.11, 0.01, 0.2], [0, 0.2, 0.06], P.clothCream, { rx: -0.2 });
    m.ball(0.028, [0, 0.39, 0.115], P.brickPale);
    for (const x of [-0.08, 0.08]) m.box([0.1, 0.05, 0.16], [x, 0, 0.07], P.ink);
    m.cyl([0.012, 0.012, 0.55], [0.2, 0, 0.05], P.log, { seg: 5 });
    m.box([0.12, 0.05, 0.05], [0.2, 0.52, 0.05], P.steel);
  },
  trophy: (m) => {
    m.cyl([0.04, 0.05, 1.15], [0, 0, 0], P.log, { seg: 7 });
    m.ball(0.17, [0, 1.24, 0], P.clothCream, { sy: 1.1 });
    m.box([0.17, 0.1, 0.12], [0, 1.05, 0.07], P.clothCream);
    for (const x of [-0.06, 0.06]) m.ball(0.042, [x, 1.26, 0.135], P.ink);
    m.box([0.55, 0.06, 0.06], [0, 0.85, 0], P.plankDark);
    m.box([0.32, 0.035, 0.26], [0, 1.38, 0], P.clothRed, { bevel: 0.02 });
    m.tube(
      [
        [-0.2, 0.88, 0],
        [-0.22, 0.6, 0.04],
        [-0.18, 0.5, 0],
      ],
      0.012,
      P.rope,
    );
  },
};

export function sawDisc(m: ModelBuilder, r: number): void {
  const teeth = 18;
  const outline = Array.from({ length: teeth * 2 }, (_, i): [number, number] => {
    const a = (i / (teeth * 2)) * Math.PI * 2 + (i % 2 ? 0.09 : 0);
    return [Math.cos(a) * (i % 2 ? r : r * 0.85), Math.sin(a) * (i % 2 ? r : r * 0.85)];
  });
  m.shape(outline, 0.02, [0, 0, 0], P.bright);
  m.cyl([r * 0.24, r * 0.24, 0.06], [0, -0.03, 0], P.rust, { rx: HALF });
}
