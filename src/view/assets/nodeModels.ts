import type { ModelBuilder, Surface } from '../core/ModelBuilder';
import { P } from './palette';
import type { Draw } from './wallModels';

const HALF = Math.PI / 2;

/** Branch that tapers and splits; its children start staggered along the parent. */
function branch(m: ModelBuilder, length: number, r: number, depth: number): void {
  m.cyl([r * 0.45, r, length], [0, 0, 0], P.bark, { seg: 6 });
  if (depth === 0) return;
  const count = depth > 1 ? 4 : 3;
  for (let i = 0; i < count; i++) {
    const along = 0.42 + (i / count) * 0.56;
    const draw = (): void => branch(m, length * m.rand(0.5, 0.78), r * (1 - along * 0.5) * 0.6, depth - 1);
    m.at([0, length * along, 0], draw, { rx: m.rand(0.35, 0.95), ry: i * 2.4 + m.rand(-0.4, 0.4) });
  }
}

/** Tier of a pine: a branch with tufts of withered needles. */
function bough(m: ModelBuilder, length: number): void {
  m.cyl([0.008, 0.028, length], [0, 0, 0], P.bark, { seg: 4 });
  for (let i = 0; i < 5; i++) {
    const y = length * (0.25 + i * 0.17);
    for (const side of [-0.8, 0.8]) m.at([0, y, 0], () => m.box([0.05, length * 0.34, 0.05], [0, 0, 0], i % 3 ? P.needle : P.greenDark, { bend: 0.018, bevel: 0.01 }), { rz: side });
  }
}

function car(m: ModelBuilder, body: Surface, length: number, van: boolean): void {
  const l = length / 2;
  const profile: [number, number][] = van
    ? [
        [-l, 0.32],
        [l, 0.32],
        [l, 0.92],
        [l - 0.55, 1.06],
        [l - 1.05, 1.78],
        [-l + 0.05, 1.82],
        [-l, 1.6],
      ]
    : [
        [-l, 0.3],
        [l, 0.3],
        [l, 0.68],
        [l - 0.95, 0.84],
        [-l + 0.7, 0.88],
        [-l, 0.78],
      ];
  m.shape(profile, 1.62, [0, 0, 0], body, { bend: 0.012 });
  if (van) {
    m.shape(
      [
        [l - 0.6, 1.08],
        [l - 0.5, 1.08],
        [l - 0.98, 1.7],
        [l - 1.08, 1.7],
      ],
      1.4,
      [0.03, 0, 0],
      P.paneDark,
    );
    m.box([0.62, 0.42, 1.66], [l - 1.42, 1.14, 0], P.paneDark, { bevel: 0.02 });
    m.box([length * 0.5, 0.05, 1.68], [-l * 0.36, 0.98, 0], P.cream);
  } else {
    m.shape(
      [
        [-1.2, 0],
        [1, 0],
        [0.42, 0.5],
        [-0.78, 0.52],
      ],
      1.4,
      [-0.1, 0.84, 0],
      body,
    );
    m.shape(
      [
        [-1.12, 0.03],
        [0.9, 0.03],
        [0.38, 0.43],
        [-0.74, 0.45],
      ],
      1.44,
      [-0.1, 0.84, 0],
      P.paneDark,
    );
    m.box([0.09, 0.5, 1.46], [-0.22, 0.85, 0], body);
    m.box([0.8, 0.03, 1.3], [1.25, 0.77, 0], P.rust, { rz: -0.16, ry: 0.06 });
  }
  const wheel = (x: number, z: number, flat: boolean): void => {
    m.cyl([0.32, 0.32, 0.2], [x, flat ? 0.16 : 0.22, z], P.rubber, { rx: HALF, seg: 16 });
    m.cyl([0.17, 0.17, 0.22], [x, flat ? 0.15 : 0.21, z], P.rust, { rx: HALF, seg: 10 });
  };
  wheel(l - 0.72, 0.74, false);
  wheel(l - 0.72, -0.74, true);
  wheel(-l + 0.72, 0.74, false);
  wheel(-l + 0.72, -0.74, false);
  m.box([0.1, 0.18, 1.66], [l + 0.02, 0.32, 0], P.steel, { rx: 0.05 });
  m.box([0.1, 0.18, 1.66], [-l - 0.02, 0.34, 0], P.steel);
  for (const z of [-0.58, 0.58]) {
    m.cyl([0.11, 0.11, 0.04], [l + 0.01, 0.58, z], P.pane, { rz: HALF });
    m.box([0.04, 0.12, 0.24], [-l, 0.62, z], P.plasticRed);
  }
  m.box([0.05, 0.2, 0.8], [l + 0.02, 0.5, 0], P.ink);
  m.rock(0.12, [l - 0.4, 0.04, 0.95], P.pane, { sy: 0.2 });
}

const heap = (m: ModelBuilder, n: number, spread: number, size: number, tones: Surface[]): void => {
  for (let i = 0; i < n; i++) {
    const a = m.rand(0, 6.28);
    const r = m.rand(0, spread);
    m.rock(size * m.rand(0.6, 1.25), [Math.cos(a) * r, size * 0.5 + (spread - r) * m.rand(0.1, 0.75), Math.sin(a) * r], tones[i % tones.length]);
  }
};

/** Loosened soil between four stakes with a string around them. */
const digSite = (m: ModelBuilder, tones: Surface[]): void => {
  for (let i = 0; i < 13; i++) m.rock(m.rand(0.05, 0.1), [m.rand(-0.34, 0.34), 0.02, m.rand(-0.34, 0.34)], tones[i % tones.length], { sy: 0.55 });
  for (const x of [-0.43, 0.43]) for (const z of [-0.43, 0.43]) m.cyl([0.02, 0.026, 0.27], [x, 0, z], P.plankPale, { seg: 6, rz: m.rand(-0.12, 0.12) });
  for (const side of [-0.43, 0.43]) {
    m.box([0.86, 0.014, 0.014], [0, 0.21, side], P.red, { bevel: 0.002 });
    m.box([0.014, 0.014, 0.86], [side, 0.21, 0], P.red, { bevel: 0.002 });
  }
};

/** Models with their number of variants: each node picks one from its own id. */
export const NODE_MODELS: Readonly<Record<string, { variants: number; draw: (m: ModelBuilder, variant: number) => void }>> = {
  digdirt: { variants: 2, draw: (m) => digSite(m, [P.earth, P.soil, P.concreteDark]) },
  diggrass: { variants: 2, draw: (m) => digSite(m, [P.earth, P.soil, P.needle]) },
  tree: {
    variants: 4,
    draw: (m) => {
      m.at([0, 0, 0], () => branch(m, m.rand(1.2, 1.7), 0.17, 3), { rx: m.rand(-0.1, 0.1), ry: m.rand(0, 6), rz: m.rand(-0.1, 0.1) });
      for (let i = 0; i < 4; i++) m.at([0, 0.05, 0], () => m.cyl([0.03, 0.08, 0.42], [0, 0.05, 0], P.bark, { seg: 5 }), { rx: 1.35, ry: i * 1.6 + 0.4 });
    },
  },
  pine: {
    variants: 3,
    draw: (m) => {
      m.cyl([0.04, 0.14, 3.4], [0, 0, 0], P.bark, { seg: 7, bend: 0.015 });
      for (let i = 0; i < 18; i++) {
        const y = 0.8 + i * 0.14;
        m.at([0, y, 0], () => bough(m, (3.7 - y) * 0.42 * m.rand(0.75, 1.1)), { rx: m.rand(1.35, 1.75), ry: i * 2.4 });
      }
    },
  },
  stump: {
    variants: 2,
    draw: (m) => {
      m.cyl([0.22, 0.29, 0.34], [0, 0, 0], P.bark, { seg: 9, bend: 0.02 });
      m.cyl([0.2, 0.2, 0.02], [0, 0.335, 0], P.plankPale, { seg: 9 });
      for (let i = 0; i < 4; i++) m.at([0, 0.03, 0], () => m.cyl([0.03, 0.08, 0.45], [0, 0.12, 0], P.bark, { seg: 5 }), { rx: 1.4, ry: i * 1.57 });
    },
  },
  branches: {
    variants: 3,
    draw: (m) => {
      for (let i = 0; i < 5; i++)
        m.cyl([0.02, 0.04, m.rand(0.5, 0.85)], [m.rand(-0.15, 0.15), m.rand(-0.32, -0.2), m.rand(-0.15, 0.15)], i % 2 ? P.log : P.plank, {
          rx: HALF,
          ry: m.rand(-0.6, 0.6),
          rz: m.rand(-0.5, 0.5),
          seg: 6,
        });
    },
  },
  scrapheap: {
    variants: 3,
    draw: (m) => {
      m.box([0.42, 0.03, 0.34], [0.05, 0.02, 0], P.rust, { rx: 0.12, ry: 0.4, bend: 0.03 });
      m.box([0.3, 0.03, 0.24], [-0.12, 0.09, 0.1], P.teal, { rz: 0.3, bend: 0.03 });
      m.cyl([0.035, 0.035, 0.55], [0.08, -0.15, -0.08], P.steel, { rx: HALF, ry: 1, seg: 7 });
      m.ring(0.1, 0.03, [-0.18, 0.08, -0.16], P.rust, { rx: 1.3, seg: 9 });
      m.box([0.12, 0.12, 0.12], [0.2, 0.05, 0.15], P.mustard, { ry: 0.6 });
    },
  },
  shrub: {
    variants: 2,
    draw: (m) => {
      for (let i = 0; i < 22; i++) {
        const a = i * 2.4;
        m.at([0, 0, 0], () => m.box([0.07, 0.42, 0.012], [0, 0, 0], i % 3 ? P.green : P.straw, { bevel: 0.003 }), { rx: m.rand(0.1, 0.95), ry: a });
      }
      for (let i = 0; i < 6; i++) m.ball(0.045, [m.rand(-0.22, 0.22), m.rand(0.14, 0.32), m.rand(-0.22, 0.22)], P.plasticRed, { seg: 7 });
    },
  },
  rubble: {
    variants: 3,
    draw: (m) => {
      heap(m, 13, 0.36, 0.2, [P.concrete, P.concreteDark, P.brick]);
      for (let i = 0; i < 3; i++) m.cyl([0.014, 0.014, 0.8], [m.rand(-0.2, 0.2), 0.1, m.rand(-0.2, 0.2)], P.rust, { rx: m.rand(-0.9, 0.9), rz: m.rand(-0.9, 0.9), seg: 5 });
    },
  },
  slab: {
    variants: 2,
    draw: (m) => {
      m.box([1.7, 0.2, 0.8], [0, 0.28, 0], P.concrete, { rz: 0.2, rx: 0.12, bend: 0.03 });
      m.box([0.8, 0.18, 0.7], [-0.5, 0, 0.1], P.concreteDark, { ry: 0.3, bend: 0.03 });
      heap(m, 8, 0.7, 0.13, [P.concrete, P.brick]);
      for (let i = 0; i < 4; i++) m.cyl([0.014, 0.014, 0.4], [0.95, 0.42, -0.3 + i * 0.2], P.rust, { rz: -1.2 + m.rand(-0.3, 0.3), seg: 5 });
    },
  },
  car: { variants: 4, draw: (m, v) => car(m, [P.red, P.teal, P.cream, P.mustard][v], 3.7, false) },
  van: { variants: 2, draw: (m, v) => car(m, [P.blue, P.olive][v], 4.7, true) },
  barrel: {
    variants: 3,
    draw: (m, v) => {
      const s = [P.rust, P.blue, P.mustard][v];
      m.cyl([0.29, 0.29, 0.86], [0, 0, 0], s, { seg: 18 });
      for (const y of [0.02, 0.29, 0.58, 0.85]) m.ring(0.29, 0.02, [0, y, 0], s, { rx: HALF, seg: 18 });
      m.cyl([0.05, 0.05, 0.03], [0.14, 0.86, 0], P.dark, { seg: 8 });
    },
  },
  tires: {
    variants: 2,
    draw: (m) => {
      for (let i = 0; i < 4; i++) m.ring(0.26, 0.115, [m.rand(-0.04, 0.04), 0.115 + i * 0.22, m.rand(-0.04, 0.04)], P.rubber, { rx: HALF, seg: 16 });
      m.ring(0.26, 0.115, [0.42, 0.32, 0.15], P.rubber, { ry: 1.1, rx: -0.3, seg: 16 });
    },
  },
  trash: {
    variants: 2,
    draw: (m) => {
      m.ball(0.25, [-0.08, 0.19, 0], P.black, { sy: 0.8, bend: 0.03, seg: 9 });
      m.ball(0.19, [0.22, 0.15, 0.12], P.ink, { sy: 0.8, bend: 0.03, seg: 9 });
      m.cyl([0.02, 0.06, 0.1], [-0.08, 0.36, 0], P.black, { seg: 6 });
      m.cyl([0.05, 0.05, 0.13], [0.28, 0, -0.18], P.red, { rx: HALF, seg: 8 });
      m.box([0.22, 0.16, 0.18], [-0.22, 0, 0.24], P.canvas, { ry: 0.5 });
    },
  },
  crate: {
    variants: 2,
    draw: (m) => {
      m.box([0.72, 0.54, 0.72], [0, 0, 0], P.plank);
      for (const x of [-0.33, 0.33]) for (const z of [-0.37, 0.37]) m.box([0.1, 0.58, 0.05], [x, 0, z], P.plankPale);
      for (const z of [-0.38, 0.38]) m.box([0.74, 0.08, 0.04], [0, 0.23, z], P.plankDark, { rz: 0.6 });
      m.box([0.76, 0.05, 0.76], [0.04, 0.54, 0.02], P.plankDark, { ry: 0.09 });
    },
  },
  /** Torn backpack, rags and a tin. */
  spoils: {
    variants: 3,
    draw: (m, v) => {
      const bag = [P.canvas, P.clothGreen, P.clothBlue][v];
      m.box([0.72, 0.03, 0.5], [0.04, 0, 0.02], P.clothDark, { ry: 0.4, bend: 0.05 });
      m.at([-0.08, 0.02, -0.02], () => {
        m.box([0.38, 0.4, 0.24], [0, 0, 0], bag, { bevel: 0.07, bend: 0.02 });
        m.box([0.4, 0.07, 0.27], [0, 0.36, 0.02], P.clothDark, { bevel: 0.03, bend: 0.015 });
        m.box([0.24, 0.17, 0.08], [0, 0.05, 0.15], bag, { bevel: 0.03 });
        for (const x of [-0.12, 0.12]) m.box([0.045, 0.4, 0.02], [x, 0.02, 0.135], P.rope, { bevel: 0.006 });
      }, { rx: -0.42, ry: 0.5, rz: 0.12 });
      m.cyl([0.055, 0.055, 0.13], [0.28, 0.03, 0.16], P.bright, { seg: 9 });
      m.box([0.32, 0.03, 0.09], [0.14, 0.03, -0.24], P.rust, { ry: 0.9, bend: 0.01 });
    },
  },
  /** Open iron box: a big one was carrying it. */
  trove: {
    variants: 2,
    draw: (m, v) => {
      const paint = v ? P.olive : P.mustard;
      m.box([0.84, 0.03, 0.62], [0, 0, 0.02], P.clothDark, { ry: 0.2, bend: 0.05 });
      m.box([0.66, 0.28, 0.4], [0, 0.03, 0], paint, { bevel: 0.03 });
      m.box([0.58, 0.02, 0.32], [0, 0.3, 0], P.ink);
      m.box([0.66, 0.34, 0.05], [0, 0.27, -0.25], paint, { rx: -0.3, bevel: 0.02 });
      for (const x of [-0.24, 0.24]) m.box([0.06, 0.3, 0.43], [x, 0.025, 0], P.dark, { bevel: 0.012 });
      m.ring(0.1, 0.035, [-0.13, 0.36, 0.02], P.brass, { rx: 1.1, seg: 10 });
      m.cyl([0.035, 0.035, 0.5], [0.1, 0.33, 0.02], P.bright, { rz: 1.1, seg: 8 });
      m.box([0.16, 0.12, 0.12], [0.16, 0.3, 0.06], P.plasticRed, { ry: 0.5 });
    },
  },
  pallet: {
    variants: 2,
    draw: (m) => {
      for (let l = 0; l < 2; l++)
        m.at(
          [0, l * 0.15, 0],
          () => {
            for (let i = 0; i < 5; i++) m.box([0.9, 0.03, 0.14], [0, 0.1, -0.36 + i * 0.18], P.plankPale, { bevel: 0.008 });
            for (const x of [-0.38, 0, 0.38]) m.box([0.09, 0.1, 0.86], [x, 0, 0], P.plank);
          },
          { ry: l * 0.15 },
        );
    },
  },
  cabinet: {
    variants: 2,
    draw: (m, v) => {
      m.box([0.84, v ? 1.5 : 0.84, 0.5], [0, 0.03, -0.2], P.plankDark);
      for (const x of [-0.2, 0.2]) {
        m.box([0.37, v ? 1.36 : 0.7, 0.04], [x, 0.1, 0.06], P.plank, { ry: x > 0 ? 0.12 : 0 });
        m.ball(0.022, [x * 0.4, v ? 0.8 : 0.5, 0.1], P.brass, { seg: 7 });
      }
      m.box([0.88, 0.05, 0.54], [0, v ? 1.53 : 0.87, -0.2], P.plankPale);
      if (!v) {
        m.cyl([0.06, 0.05, 0.16], [-0.2, 0.92, -0.2], P.teal);
        m.box([0.24, 0.02, 0.18], [0.16, 0.92, -0.15], P.paper, { ry: 0.4 });
      }
    },
  },
  oldfridge: {
    variants: 1,
    draw: (m) => {
      m.box([0.76, 1.62, 0.64], [0, 0.04, -0.12], P.cream, { bevel: 0.05 });
      m.box([0.72, 1.04, 0.06], [0.02, 0.08, 0.24], P.cream, { bevel: 0.03, ry: 0.06 });
      m.box([0.72, 0.44, 0.06], [0, 1.18, 0.23], P.cream, { bevel: 0.03 });
      m.box([0.035, 0.3, 0.05], [-0.28, 0.7, 0.29], P.bright);
      m.box([0.035, 0.2, 0.05], [-0.28, 1.26, 0.28], P.bright);
      m.box([0.12, 0.1, 0.01], [0.12, 1.4, 0.265], P.clothRed);
    },
  },
  locker: {
    variants: 2,
    draw: (m, v) => {
      const s = v ? P.olive : P.blue;
      m.box([0.8, 1.7, 0.5], [0, 0.04, -0.16], s);
      for (const x of [-0.2, 0.2]) {
        m.box([0.37, 1.58, 0.035], [x, 0.1, 0.105], s, { ry: x > 0 ? -0.1 : 0 });
        for (let i = 0; i < 4; i++) m.box([0.22, 0.022, 0.02], [x, 1.38 + i * 0.06, 0.13], P.ink, { bevel: 0.002 });
      }
    },
  },
  medcabinet: {
    variants: 1,
    draw: (m) => {
      m.box([0.8, 1.5, 0.42], [0, 0.04, -0.2], P.cream);
      m.box([0.7, 0.62, 0.03], [0, 0.82, 0.02], P.pane);
      m.box([0.1, 0.34, 0.03], [0, 0.3, 0.03], P.plasticRed);
      m.box([0.34, 0.1, 0.03], [0, 0.42, 0.03], P.plasticRed);
      for (let i = 0; i < 4; i++) m.cyl([0.04, 0.04, 0.14], [-0.24 + i * 0.16, 1.55, -0.2], i % 2 ? P.bottleBrown : P.pane, { seg: 8 });
    },
  },
  vending: {
    variants: 2,
    draw: (m, v) => {
      m.box([0.88, 1.8, 0.68], [0, 0.03, -0.1], v ? P.blue : P.red);
      m.box([0.56, 1.2, 0.04], [-0.12, 0.5, 0.25], P.paneDark);
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < 4; i++)
          if (m.rand(0, 1) > 0.45) m.cyl([0.045, 0.045, 0.13], [-0.32 + i * 0.135, 0.58 + r * 0.27, 0.28], [P.plasticRed, P.mustard, P.teal][i % 3], { seg: 8 });
      m.box([0.16, 0.36, 0.04], [0.3, 0.95, 0.25], P.steel);
      m.box([0.5, 0.16, 0.05], [-0.1, 0.2, 0.25], P.ink);
      m.box([0.8, 0.14, 0.03], [0, 1.68, 0.25], P.cream);
    },
  },
  oldtv: {
    variants: 1,
    draw: (m) => {
      m.box([0.7, 0.34, 0.44], [0, 0, 0], P.plankDark);
      m.box([0.62, 0.48, 0.42], [0, 0.36, 0], P.plank, { bevel: 0.04 });
      m.box([0.42, 0.34, 0.03], [-0.06, 0.43, 0.21], P.paneDark, { bevel: 0.012 });
      for (const y of [0.55, 0.68]) m.cyl([0.03, 0.03, 0.04], [0.23, y, 0.21], P.brass, { rx: HALF, seg: 8 });
      for (const s of [-1, 1]) m.cyl([0.006, 0.01, 0.45], [s * 0.08, 0.84, 0], P.bright, { rz: -s * 0.45, seg: 5 });
    },
  },
  pump: {
    variants: 1,
    draw: (m) => {
      m.box([0.72, 0.1, 0.6], [0, 0, 0], P.concrete);
      m.box([0.56, 1.35, 0.42], [0, 0.1, 0], P.red);
      m.box([0.44, 0.34, 0.03], [0, 1, 0.21], P.cream);
      m.box([0.3, 0.1, 0.02], [0, 1.12, 0.23], P.ink);
      m.cyl([0.24, 0.24, 0.1], [0, 1.55, 0], P.cream, { rx: HALF, seg: 20 });
      m.tube(
        [
          [0.28, 1.1, 0],
          [0.5, 0.6, 0.1],
          [0.42, 0.25, 0.1],
          [0.32, 0.7, 0.1],
        ],
        0.025,
        P.rubber,
      );
      m.box([0.06, 0.22, 0.1], [0.32, 0.72, 0.1], P.dark);
    },
  },
  lamppost: {
    variants: 2,
    draw: (m) => {
      m.cyl([0.1, 0.13, 0.3], [0, 0, 0], P.dark);
      m.at(
        [0, 0, 0],
        () => {
          m.cyl([0.045, 0.075, 3.6], [0, 0.2, 0], P.steel, { seg: 9 });
          m.tube(
            [
              [0, 3.75, 0],
              [0.15, 4.05, 0],
              [0.6, 4.1, 0],
            ],
            0.035,
            P.steel,
          );
          m.box([0.46, 0.09, 0.2], [0.78, 4.04, 0], P.dark);
          m.box([0.36, 0.03, 0.15], [0.8, 4.02, 0], P.pane);
        },
        { rx: m.rand(-0.09, 0.09), ry: m.rand(0, 6), rz: m.rand(-0.09, 0.09) },
      );
    },
  },
  roadsign: {
    variants: 3,
    draw: (m, v) => {
      m.at(
        [0, 0, 0],
        () => {
          m.cyl([0.03, 0.03, 2], [0, 0, 0], P.steel, { seg: 7 });
          if (v === 0) {
            m.cyl([0.32, 0.32, 0.03], [0, 1.7, 0.03], P.red, { rx: HALF, seg: 8, ry: 0 });
            m.box([0.4, 0.09, 0.02], [0, 1.67, 0.055], P.cream);
          } else if (v === 1) {
            m.box([0.52, 0.52, 0.03], [0, 1.42, 0.03], P.mustard, { rz: Math.PI / 4 });
            m.box([0.07, 0.24, 0.02], [0, 1.62, 0.05], P.ink);
            m.box([0.07, 0.06, 0.02], [0, 1.52, 0.05], P.ink);
          } else {
            m.box([0.95, 0.4, 0.03], [0.1, 1.5, 0.03], P.teal);
            m.box([0.7, 0.05, 0.02], [0.1, 1.74, 0.05], P.cream);
            m.box([0.45, 0.05, 0.02], [0, 1.6, 0.05], P.cream);
          }
        },
        { rx: m.rand(-0.15, 0.15), rz: m.rand(-0.18, 0.18) },
      );
    },
  },
};

export const DETAIL_MODELS: Readonly<Record<string, Draw>> = {
  tuft: (m) => {
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4;
      m.at(
        [Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13],
        () =>
          m.shape(
            [
              [-0.012, 0],
              [0.012, 0],
              [0.004, 0.24],
              [0, 0.34],
            ],
            0.004,
            [0, 0, 0],
            i % 3 ? P.straw : P.needle,
          ),
        { rx: m.rand(0.1, 0.6), ry: a },
      );
    }
  },
  pebble: (m) => {
    m.rock(0.06, [0, 0.02, 0], P.concreteDark);
    m.rock(0.035, [0.12, 0.01, 0.05], P.concrete);
    m.rock(0.03, [-0.07, 0.01, 0.1], P.concreteDark);
  },
};
