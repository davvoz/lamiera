import type { ModelBuilder } from '../core/ModelBuilder';
import { metal } from '../core/ModelBuilder';
import { P } from './palette';

export type Draw = (m: ModelBuilder) => void;
const H = 2;

/** Braccio di muro: dal centro della casella verso +x, lungo mezza casella. */
const planks =
  (surface = P.plank): Draw =>
  (m) => {
    for (let i = 0; i < 5; i++)
      m.box([0.56, 0.36, 0.09], [0.27, 0.06 + i * 0.385, m.rand(-0.015, 0.015)], i % 2 ? surface : P.plankPale, { rz: m.rand(-0.025, 0.025), bend: 0.006 });
    m.box([0.1, H * 0.97, 0.07], [0.42, 0, -0.085], P.plankDark, { rz: m.rand(-0.04, 0.04) });
  };

export const WALL_MODELS: Readonly<Record<string, Draw>> = {
  'woodwall.post': (m) => {
    m.cyl([0.095, 0.115, H + 0.12], [0, 0, 0], P.log, { seg: 8, bend: 0.01 });
    m.cyl([0.02, 0.1, 0.14], [0, H + 0.12, 0], P.plankPale, { seg: 8 });
  },
  'woodwall.arm': planks(),
  'scrapwall.post': (m) => {
    m.box([0.17, H + 0.08, 0.17], [0, 0, 0], P.rust);
    m.box([0.22, 0.05, 0.22], [0, H + 0.08, 0], P.dark);
  },
  'scrapwall.arm': (m) => {
    m.corrugated(0.54, 1.02, [0.27, 0.03, 0.04], [P.teal, P.cream, P.rust][Math.floor(m.rand(0, 3))]);
    m.corrugated(0.54, 1, [0.27, 0.98, 0], P.rust, { rz: 0.02 });
    m.box([0.52, 0.09, 0.05], [0.27, 0.42, 0.085], P.dark);
    m.box([0.52, 0.09, 0.05], [0.27, 1.5, 0.06], P.steel);
    m.box([0.3, 0.34, 0.03], [0.26, 1.05, 0.075], P.mustard, { rz: 0.14 });
  },
  'concretewall.post': (m) => {
    m.box([0.42, H + 0.06, 0.42], [0, 0, 0], P.concrete, { bevel: 0.04 });
    m.box([0.46, 0.12, 0.46], [0, 0, 0], P.concreteDark, { bevel: 0.03 });
  },
  'concretewall.arm': (m) => {
    m.box([0.54, H, 0.32], [0.27, 0, 0], P.concrete, { bevel: 0.03 });
    m.box([0.54, 0.14, 0.4], [0.27, 0, 0], P.concreteDark, { bevel: 0.03 });
    for (const x of [0.14, 0.4]) m.cyl([0.014, 0.014, 0.2], [x, H, m.rand(-0.06, 0.06)], P.rust, { seg: 5, rz: m.rand(-0.3, 0.3) });
  },
  'tirewall.post': (m) => {
    for (let i = 0; i < 7; i++) m.ring(0.2, 0.115, [m.rand(-0.02, 0.02), 0.12 + i * 0.225, m.rand(-0.02, 0.02)], P.rubber, { rx: Math.PI / 2, seg: 12 });
    m.cyl([0.13, 0.13, 1.6], [0, 0, 0], P.soil, { seg: 8 });
  },
  'tirewall.arm': (m) => {
    for (let i = 0; i < 7; i++) m.ring(0.19, 0.11, [0.34 + (i % 2) * 0.09, 0.12 + i * 0.225, m.rand(-0.03, 0.03)], P.rubber, { rx: Math.PI / 2, seg: 12 });
  },
  'carwall.post': (m) => {
    m.box([0.4, 0.62, 0.42], [0, 0, 0], P.blue, { bend: 0.03 });
    m.box([0.42, 0.6, 0.4], [0, 0.62, 0], P.red, { bend: 0.035 });
    m.box([0.4, 0.64, 0.42], [0, 1.22, 0], P.cream, { bend: 0.03 });
  },
  'carwall.arm': (m) => {
    m.box([0.5, 0.6, 0.38], [0.28, 0, 0], P.mustard, { bend: 0.04 });
    m.box([0.5, 0.58, 0.4], [0.28, 0.6, 0], P.teal, { bend: 0.04 });
    m.box([0.5, 0.62, 0.36], [0.28, 1.18, 0], P.rust, { bend: 0.04 });
    m.cyl([0.1, 0.1, 0.03], [0.3, 0.8, 0.2], P.pane, { rx: Math.PI / 2 });
  },
  'glasswall.post': (m) => {
    m.box([0.1, H, 0.1], [0, 0, 0], P.dark);
  },
  'glasswall.arm': (m) => {
    m.box([0.54, 0.12, 0.08], [0.27, 0, 0], P.dark);
    m.box([0.54, 0.08, 0.08], [0.27, H - 0.08, 0], P.dark);
    for (let i = 0; i < 4; i++) m.box([0.5, 0.42, 0.03], [0.27, 0.13 + i * 0.445, 0], i % 2 ? P.pane : P.bottle, { bevel: 0.008 });
  },
  'railing.post': (m) => {
    m.cyl([0.05, 0.06, 0.95], [0, 0, 0], P.log, { seg: 7 });
    m.cyl([0.005, 0.05, 0.1], [0, 0.95, 0], P.plankPale, { seg: 7 });
  },
  'railing.arm': (m) => {
    m.box([0.54, 0.12, 0.05], [0.27, 0.32, 0], P.plank, { rz: 0.03 });
    m.box([0.54, 0.12, 0.05], [0.27, 0.66, 0], P.plankPale, { rz: -0.04 });
  },
  'shockfence.post': (m) => {
    m.cyl([0.045, 0.06, 1.3], [0, 0, 0], P.steel, { seg: 8 });
    for (const y of [0.35, 0.7, 1.05]) m.cyl([0.075, 0.075, 0.07], [0, y, 0], P.cream, { seg: 10 });
    m.ball(0.06, [0, 1.36, 0], P.cyan);
  },
  'shockfence.arm': (m) => {
    for (const y of [0.38, 0.73, 1.08]) m.cyl([0.01, 0.01, 0.52], [0.27, y - 0.26, 0], P.copper, { rz: Math.PI / 2, seg: 5 });
    m.box([0.16, 0.12, 0.02], [0.27, 0.68, 0.02], P.mustard);
  },
  'brickwall.post': (m) => {
    brickCourse(m, 0, 0.3);
  },
  'brickwall.arm': (m) => {
    brickCourse(m, 0.27, 0.5);
  },
};

function brickCourse(m: ModelBuilder, cx: number, width: number): void {
  m.box([width + 0.04, 1.84, 0.21], [cx, 0, 0], P.plaster, { bevel: 0.01 });
  for (let row = 0; row < 9; row++) {
    const y = row * 0.205;
    const shift = row % 2 ? 0.07 : -0.05;
    for (const side of [-1, 1])
      if (m.rand(0, 1) > 0.32 || row < 2)
        m.box([width * 0.82, 0.175, 0.05], [cx + shift * 0.6, y + 0.015, side * 0.105], m.rand(0, 1) > 0.4 ? P.brick : P.brickPale, { bevel: 0.012 });
  }
  if (m.rand(0, 1) > 0.4) m.box([width * 0.6, m.rand(0.08, 0.22), 0.2], [cx, 1.83, 0], P.brick, { bend: 0.02 });
}

/** Pannelli che occupano la casella intera, orientati come il muro in cui stanno. */
export const PANEL_MODELS: Readonly<Record<string, Draw>> = {
  loophole: (m) => {
    m.corrugated(1, 0.95, [0, 0, 0], P.rust);
    m.corrugated(1, 0.5, [0, 1.45, 0], P.teal);
    for (const x of [-0.45, 0, 0.45]) m.box([0.1, H, 0.12], [x, 0, -0.04], P.dark);
    m.box([1, 0.08, 0.18], [0, 0.92, 0], P.steel);
    m.box([1, 0.08, 0.18], [0, 1.42, 0], P.steel);
  },
  wooddoorframe: (m) => {
    for (const x of [-0.45, 0.45]) m.box([0.12, H + 0.05, 0.2], [x, 0, 0], P.plankDark);
    m.box([1.02, 0.14, 0.22], [0, H - 0.05, 0], P.plankDark);
  },
  wooddoorleaf: (m) => {
    for (let i = 0; i < 4; i++) m.box([0.185, 1.86, 0.06], [0.1 + i * 0.193, 0.03, 0], i % 2 ? P.plank : P.plankPale, { bevel: 0.012 });
    for (const y of [0.35, 1.4]) m.box([0.76, 0.12, 0.04], [0.39, y, 0.05], P.rust);
    m.ball(0.04, [0.7, 0.95, 0.08], P.brass);
  },
  metaldoorframe: (m) => {
    for (const x of [-0.45, 0.45]) m.box([0.14, H + 0.08, 0.26], [x, 0, 0], P.dark);
    m.box([1.04, 0.16, 0.28], [0, H - 0.05, 0], P.mustard);
  },
  metaldoorleaf: (m) => {
    m.box([0.8, 1.88, 0.09], [0.4, 0.02, 0], P.olive);
    for (const y of [0.15, 0.95, 1.65]) m.box([0.78, 0.08, 0.05], [0.4, y, 0.06], P.steel);
    m.ring(0.12, 0.022, [0.4, 1.32, 0.09], P.red, { seg: 14 });
    m.box([0.26, 0.09, 0.03], [0.4, 0.55, 0.06], P.pane);
  },
  olddoorframe: (m) => {
    for (const x of [-0.45, 0.45]) m.box([0.12, 1.95, 0.24], [x, 0, 0], P.plaster);
    m.box([1.02, 0.12, 0.24], [0, 1.88, 0], P.plankDark);
  },
  olddoorleaf: (m) => {
    m.box([0.78, 1.84, 0.06], [0.39, 0.02, 0], metal(0x6a7d6b, 0.6, 0.8));
    for (const y of [0.25, 1.05]) m.box([0.5, 0.6, 0.03], [0.39, y, 0.035], P.plankDark);
    m.ball(0.035, [0.7, 0.95, 0.06], P.brass);
  },
  ruinwindow: (m) => {
    m.box([1.02, 0.75, 0.21], [0, 0, 0], P.plaster);
    m.box([1.02, 0.24, 0.21], [0, 1.62, 0], P.plaster);
    for (let i = 0; i < 4; i++) m.box([0.22, 0.16, 0.06], [-0.36 + i * 0.24, 0.08 + (i % 2) * 0.2, 0.1], P.brick);
    m.box([1.02, 0.06, 0.3], [0, 0.74, 0], P.concrete);
    for (const x of [-0.46, 0, 0.46]) m.box([0.06, 0.86, 0.08], [x, 0.78, 0], P.plankDark);
    m.shape(
      [
        [-0.42, 0],
        [-0.1, 0],
        [-0.2, 0.28],
        [-0.3, 0.16],
        [-0.42, 0.5],
      ],
      0.012,
      [0, 0.8, 0],
      P.pane,
    );
    m.box([1.1, 0.16, 0.05], [0, 1.12, 0.1], P.plank, { rz: 0.2 });
  },
};
