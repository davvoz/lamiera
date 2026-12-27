import type { ModelBuilder } from '../core/ModelBuilder';
import { glass } from '../core/ModelBuilder';
import { P } from './palette';
import { sawDisc } from './structureModels';
import type { Draw } from './wallModels';

const HALF = Math.PI / 2;
const jug = (m: ModelBuilder, color: number): void => {
  m.cyl([0.2, 0.22, 0.5], [0, 0, 0], glass(color, 0.2, 0.2), { seg: 16 });
  m.cyl([0.08, 0.17, 0.12], [0, 0.5, 0], glass(color, 0.2, 0.2), { seg: 16 });
  m.cyl([0.075, 0.075, 0.08], [0, 0.62, 0], P.plasticRed);
  m.box([0.41, 0.2, 0.41], [0, 0.14, 0], P.paper, { bevel: 0.12 });
};

export const ITEM_MODELS: Readonly<Record<string, Draw>> = {
  wood: (m) => {
    for (const [x, y] of [
      [-0.17, 0],
      [0.17, 0],
      [0, 0.29],
    ]) {
      m.cyl([0.16, 0.16, 0.9], [x, y - 0.29, 0], P.bark, { rx: HALF, seg: 10 });
      m.cyl([0.13, 0.13, 0.92], [x, y - 0.3, 0], P.plankPale, { rx: HALF, seg: 10 });
    }
  },
  scrap: (m) => {
    m.box([0.7, 0.05, 0.5], [0, 0.05, 0], P.rust, { ry: 0.3, bend: 0.04 });
    m.box([0.5, 0.05, 0.4], [0.1, 0.18, 0.05], P.teal, { ry: -0.5, rz: 0.25, bend: 0.04 });
    m.cyl([0.05, 0.05, 0.8], [-0.1, 0, 0.1], P.steel, { rx: 1.2, ry: 0.9, seg: 8 });
    m.ring(0.18, 0.05, [-0.2, 0.32, 0.1], P.mustard, { rx: 1, seg: 10 });
  },
  rubble: (m) => {
    m.rock(0.3, [-0.12, 0.2, 0], P.concrete);
    m.rock(0.24, [0.26, 0.16, 0.12], P.brick);
    m.rock(0.2, [0.05, 0.44, 0.05], P.concreteDark);
    m.cyl([0.02, 0.02, 0.6], [0.2, 0.2, -0.1], P.rust, { rz: -0.6, seg: 5 });
  },
  soil: (m) => {
    m.cyl([0.12, 0.46, 0.34], [0, 0, 0], P.earth, { seg: 9, bend: 0.03 });
    for (let i = 0; i < 9; i++) m.rock(m.rand(0.07, 0.12), [Math.cos(i * 0.7) * 0.34, 0.06 + (i % 3) * 0.07, Math.sin(i * 0.7) * 0.3], i % 2 ? P.soil : P.earth);
    m.tube([[-0.1, 0.3, 0.05], [0.02, 0.4, 0.12], [0.14, 0.34, 0.2]], 0.012, P.bark);
  },
  sand: (m) => {
    m.cyl([0.04, 0.48, 0.36], [0, 0, 0], P.sand, { seg: 14, bend: 0.012 });
    m.cyl([0.03, 0.26, 0.2], [0.26, 0, 0.18], P.sand, { seg: 12, bend: 0.01 });
  },
  clay: (m) => {
    m.box([0.5, 0.24, 0.36], [-0.05, 0, 0], P.clay, { bend: 0.035, bevel: 0.09, ry: 0.3 });
    m.box([0.38, 0.22, 0.3], [0.02, 0.22, 0], P.clay, { bend: 0.035, bevel: 0.09, ry: -0.35 });
    m.ball(0.12, [0.34, 0.1, 0.16], P.clay, { sy: 0.85 });
  },
  stone: (m) => {
    m.rock(0.3, [-0.14, 0.18, 0], P.concreteDark);
    m.rock(0.24, [0.24, 0.15, 0.12], P.concrete);
    m.rock(0.2, [0.06, 0.4, 0.02], P.concrete);
  },
  ore: (m) => {
    m.rock(0.32, [-0.08, 0.2, 0], P.concreteDark);
    m.rock(0.2, [0.28, 0.13, 0.14], P.concreteDark);
    for (const [x, y, z] of [[-0.22, 0.32, 0.16], [0.02, 0.3, 0.2], [-0.05, 0.42, 0], [0.32, 0.22, 0.2]] as const) m.rock(0.09, [x, y, z], P.copper, { sy: 1 });
  },
  brick: (m) => {
    for (const [x, y, z, ry] of [[-0.17, 0, 0, 0.05], [0.17, 0, 0.02, -0.06], [-0.02, 0.17, 0, 1.5], [0.02, 0.17, 0.2, 1.62], [0.03, 0.34, 0.06, 0.4]] as const) m.box([0.3, 0.16, 0.5], [x, y, z], y > 0.1 && y < 0.3 ? P.terracottaDark : P.terracotta, { ry, bevel: 0.018 });
  },
  concrete: (m) => {
    m.cyl([0.3, 0.24, 0.42], [0, 0, 0], P.dark, { seg: 14 });
    m.cyl([0.27, 0.27, 0.04], [0, 0.4, 0], P.concrete, { seg: 14, bend: 0.01 });
    m.ring(0.3, 0.018, [0, 0.42, 0], P.steel, { rx: HALF });
    m.at([0.08, 0.42, 0], () => { m.shape([[-0.09, 0], [0.09, 0], [0, 0.26]], 0.015, [0, 0, 0], P.bright); m.cyl([0.022, 0.022, 0.2], [0, 0.22, 0], P.plank, { seg: 7 }); }, { rz: -0.5 });
  },
  cloth: (m) => {
    m.box([0.72, 0.13, 0.52], [0, 0, 0], P.clothBlue, { bevel: 0.05, bend: 0.015 });
    m.box([0.7, 0.13, 0.5], [0.01, 0.13, 0], P.clothRed, { bevel: 0.05, bend: 0.015 });
    m.box([0.68, 0.12, 0.48], [0, 0.26, 0], P.clothCream, { bevel: 0.05, bend: 0.015 });
  },
  plastic: (m) => {
    m.cyl([0.13, 0.14, 0.5], [-0.16, 0, 0], P.plasticBlue);
    m.cyl([0.05, 0.05, 0.1], [-0.16, 0.5, 0], P.plasticRed);
    m.box([0.34, 0.3, 0.28], [0.2, 0, 0.05], P.plasticRed, { bevel: 0.05 });
    m.box([0.4, 0.05, 0.34], [0.2, 0.3, 0.05], P.plasticGrey);
  },
  glass: (m) => {
    m.shape(
      [
        [-0.35, 0],
        [0.3, 0.05],
        [0.12, 0.7],
        [-0.15, 0.4],
      ],
      0.03,
      [0, 0, 0],
      P.pane,
      { rx: -0.25 },
    );
    m.shape(
      [
        [0, 0],
        [0.4, 0.1],
        [0.2, 0.5],
      ],
      0.03,
      [0.05, 0, 0.18],
      P.pane,
      { rx: -0.4, ry: 0.5 },
    );
  },
  electronics: (m) => {
    m.box([0.7, 0.04, 0.5], [0, 0.05, 0], P.greenDark, { bevel: 0.01 });
    m.box([0.2, 0.07, 0.2], [-0.12, 0.09, 0.04], P.ink);
    for (let i = 0; i < 4; i++) m.cyl([0.035, 0.035, 0.13], [0.12 + (i % 2) * 0.12, 0.09, -0.12 + Math.floor(i / 2) * 0.2], i % 2 ? P.copper : P.plasticBlue, { seg: 8 });
    for (let i = 0; i < 6; i++) m.box([0.05, 0.02, 0.09], [-0.27 + i * 0.1, 0.09, 0.21], P.brass);
  },
  chem: (m) => {
    m.cyl([0.06, 0.26, 0.46], [0, 0, 0], glass(0x86c232, 0.1, 0.15), { seg: 14 });
    m.cyl([0.065, 0.065, 0.2], [0, 0.44, 0], P.pane);
    m.cyl([0.075, 0.06, 0.07], [0, 0.63, 0], P.plankPale);
    m.box([0.18, 0.13, 0.02], [0, 0.12, 0.2], P.mustard, { rx: -0.4 });
  },
  fuel: (m) => {
    m.box([0.5, 0.58, 0.26], [0, 0, 0], P.red, { bevel: 0.05 });
    m.box([0.4, 0.05, 0.02], [0, 0.28, 0.135], P.red, { rz: 0.8 });
    m.box([0.4, 0.05, 0.02], [0, 0.28, 0.135], P.red, { rz: -0.8 });
    m.box([0.24, 0.05, 0.06], [-0.04, 0.66, 0], P.dark);
    m.box([0.04, 0.1, 0.05], [-0.14, 0.57, 0], P.dark);
    m.box([0.04, 0.1, 0.05], [0.06, 0.57, 0], P.dark);
    m.cyl([0.045, 0.045, 0.14], [0.18, 0.56, 0], P.brass, { rz: -0.4 });
  },
  seeds: (m) => {
    m.box([0.42, 0.58, 0.08], [0, 0, 0], P.paper, { bend: 0.012, rx: -0.12 });
    m.ball(0.11, [0, 0.3, 0.07], P.plasticRed);
    m.box([0.06, 0.12, 0.02], [0.02, 0.4, 0.08], P.green, { rz: 0.4 });
    for (let i = 0; i < 6; i++) m.ball(0.025, [m.rand(-0.3, 0.3), 0.02, m.rand(0.15, 0.3)], P.plankPale, { seg: 6 });
  },
  nails: (m) => {
    for (let i = 0; i < 7; i++)
      m.at(
        [m.rand(-0.2, 0.2), 0.04 + i * 0.03, m.rand(-0.15, 0.15)],
        () => {
          m.cyl([0.02, 0.02, 0.55], [0, -0.27, 0], P.bright, { seg: 6 });
          m.cyl([0.06, 0.06, 0.025], [0, 0.28, 0], P.steel, { seg: 8 });
          m.cyl([0.02, 0.001, 0.08], [0, -0.35, 0], P.bright, { seg: 6 });
        },
        { rx: HALF, ry: m.rand(0, 3) },
      );
  },
  rope: (m) => {
    for (let i = 0; i < 4; i++) m.ring(0.27 - (i % 2) * 0.03, 0.055, [0, 0.06 + i * 0.09, 0], P.rope, { rx: HALF });
    m.tube(
      [
        [0.26, 0.35, 0],
        [0.4, 0.2, 0.15],
        [0.42, 0.03, 0.3],
      ],
      0.045,
      P.rope,
    );
  },
  sheet: (m) => {
    m.corrugated(0.75, 0.62, [0, 0, 0], P.steel, { rx: -0.35 });
    m.corrugated(0.75, 0.62, [0.06, 0, 0.1], P.teal, { rx: -0.42 });
  },
  pipe: (m) => {
    m.cyl([0.085, 0.085, 0.9], [-0.1, -0.35, 0], P.steel, { rx: 1.3, ry: 0.5 });
    m.cyl([0.085, 0.085, 0.9], [0.12, -0.35, 0], P.rust, { rx: 1.3, ry: 0.5 });
    m.cyl([0.085, 0.085, 0.9], [0.02, -0.19, 0], P.steel, { rx: 1.3, ry: 0.5 });
  },
  gear: (m) => {
    m.at(
      [0, 0.36, 0],
      () => {
        m.cyl([0.26, 0.26, 0.12], [0, -0.06, 0], P.brass, { seg: 20 });
        for (let i = 0; i < 10; i++) m.at([0, 0, 0], () => m.box([0.1, 0.11, 0.12], [0.29, -0.055, 0], P.brass), { ry: i * 0.628 });
        m.cyl([0.09, 0.09, 0.14], [0, -0.07, 0], P.ink);
      },
      { rx: 1.15, rz: 0.2 },
    );
  },
  circuit: (m) => {
    m.box([0.6, 0.05, 0.6], [0, 0.03, 0], P.greenDark, { bevel: 0.01, ry: 0.4 });
    m.box([0.26, 0.09, 0.26], [0, 0.08, 0], P.ink, { ry: 0.4 });
    m.box([0.12, 0.02, 0.12], [0, 0.17, 0], P.phosphor, { ry: 0.4 });
    for (let i = 0; i < 8; i++) m.at([0, 0.08, 0], () => m.box([0.13, 0.025, 0.03], [0.2, 0, -0.06 + (i % 2) * 0.12], P.brass), { ry: 0.4 + Math.floor(i / 2) * HALF });
  },
  battery: (m) => {
    m.box([0.56, 0.4, 0.36], [0, 0, 0], P.black);
    m.box([0.57, 0.12, 0.37], [0, 0.14, 0], P.mustard);
    m.cyl([0.05, 0.05, 0.09], [-0.16, 0.4, 0], P.plasticRed);
    m.cyl([0.05, 0.05, 0.09], [0.16, 0.4, 0], P.bright);
  },
  dirtywater: (m) => jug(m, 0x7d6a38),
  water: (m) => jug(m, 0x4b9cc4),
  can: (m) => {
    m.cyl([0.21, 0.21, 0.46], [0, 0, 0], P.bright, { seg: 20 });
    m.cyl([0.215, 0.215, 0.3], [0, 0.08, 0], P.plasticRed, { seg: 20 });
    m.box([0.2, 0.12, 0.02], [0, 0.17, 0.205], P.paper);
    m.cyl([0.2, 0.2, 0.015], [0.1, 0.52, -0.1], P.bright, { rx: -0.9, seg: 20 });
  },
  veg: (m) => {
    m.ball(0.19, [-0.14, 0.18, 0.05], P.plasticRed, { sy: 0.9 });
    m.ball(0.17, [0.17, 0.16, 0.12], P.plasticRed, { sy: 0.9 });
    for (const x of [-0.14, 0.17]) for (let i = 0; i < 4; i++) m.box([0.11, 0.02, 0.035], [x, 0.34, 0.07], P.green, { ry: i * 0.785, bevel: 0.004 });
    m.cyl([0.11, 0.02, 0.55], [0.02, 0, -0.2], P.copper, { rz: 1.1 });
  },
  stew: (m) => {
    m.cyl([0.31, 0.2, 0.24], [0, 0, 0], P.brickPale, { seg: 18 });
    m.cyl([0.285, 0.285, 0.03], [0, 0.225, 0], P.brick, { seg: 18 });
    m.rock(0.07, [0.1, 0.27, 0.05], P.plasticRed);
    m.rock(0.07, [-0.1, 0.27, -0.05], P.green);
    m.rock(0.06, [-0.02, 0.27, 0.14], P.mustard);
    m.box([0.04, 0.5, 0.025], [0.2, 0.18, -0.1], P.bright, { rz: -0.6 });
  },
  coffee: (m) => {
    m.cyl([0.19, 0.17, 0.34], [0, 0, 0], P.teal, { seg: 16 });
    m.cyl([0.165, 0.165, 0.02], [0, 0.33, 0], P.soil, { seg: 16 });
    m.ring(0.1, 0.026, [0.2, 0.18, 0], P.teal);
  },
  beans: (m) => {
    m.box([0.42, 0.5, 0.26], [0, 0, 0], P.canvas, { bend: 0.025, bevel: 0.07 });
    m.box([0.2, 0.18, 0.02], [0, 0.14, 0.14], P.paper);
    for (let i = 0; i < 6; i++) m.ball(0.045, [m.rand(-0.3, 0.3), 0.04, m.rand(0.2, 0.34)], P.soil, { seg: 7, sy: 0.7 });
  },
  moonshine: (m) => {
    m.cyl([0.18, 0.19, 0.42], [0, 0, 0], glass(0xc9d8cf, 0.1, 0.08), { seg: 16 });
    m.cyl([0.13, 0.18, 0.08], [0, 0.42, 0], P.pane);
    m.cyl([0.135, 0.135, 0.07], [0, 0.5, 0], P.brass);
    for (const x of [-0.07, 0, 0.07]) m.box([0.035, 0.18, 0.02], [x, 0.12, 0.185], P.ink, { rz: 0.15 });
  },
  bandage: (m) => {
    m.cyl([0.24, 0.24, 0.32], [0, 0, 0], P.clothCream, { seg: 18 });
    m.cyl([0.08, 0.08, 0.33], [0, 0, 0], P.ink);
    m.box([0.07, 0.2, 0.02], [0, 0.06, 0.24], P.plasticRed);
    m.box([0.2, 0.07, 0.02], [0, 0.125, 0.24], P.plasticRed);
  },
  medkit: (m) => {
    m.box([0.72, 0.46, 0.3], [0, 0, 0], P.plasticRed, { bevel: 0.05 });
    m.box([0.1, 0.3, 0.02], [0, 0.08, 0.155], P.paper);
    m.box([0.3, 0.1, 0.02], [0, 0.18, 0.155], P.paper);
    m.box([0.26, 0.05, 0.08], [0, 0.5, 0], P.dark);
  },
  bolt: (m) => {
    for (let i = 0; i < 3; i++)
      m.at(
        [-0.14 + i * 0.14, 0.32, 0],
        () => {
          m.cyl([0.022, 0.022, 0.75], [0, -0.36, 0], P.plankPale, { seg: 6 });
          m.cyl([0.001, 0.06, 0.14], [0, 0.38, 0], P.bright, { seg: 4 });
          m.box([0.13, 0.13, 0.01], [0, -0.36, 0], P.clothRed, { bevel: 0.001 });
        },
        { ry: 0.3, rz: -0.7 },
      );
  },
  shell: (m) => {
    for (const [x, z] of [
      [-0.16, 0],
      [0.12, -0.08],
      [0.02, 0.18],
    ]) {
      m.cyl([0.095, 0.095, 0.36], [x, 0.1, z], P.plasticRed, { seg: 14 });
      m.cyl([0.105, 0.105, 0.12], [x, 0, z], P.brass, { seg: 14 });
    }
  },
  map: (m) => {
    m.box([0.92, 0.03, 0.66], [0, 0, 0], P.paper, { bend: 0.02 });
    for (const x of [-0.48, 0.48]) m.cyl([0.055, 0.055, 0.74], [x, -0.34, 0], P.plankDark, { rx: HALF, seg: 10 });
    m.box([0.8, 0.012, 0.07], [0, 0.034, 0.08], P.rust, { ry: 0.35 });
    m.box([0.06, 0.012, 0.5], [-0.12, 0.034, -0.02], P.rust, { ry: 0.2 });
    m.box([0.16, 0.014, 0.13], [0.2, 0.034, -0.14], P.ink);
    m.box([0.12, 0.014, 0.12], [-0.3, 0.034, -0.16], P.ink);
    m.cyl([0.05, 0.05, 0.02], [0.27, 0.034, 0.17], P.plasticRed, { seg: 12 });
  },
  marker: (m) => {
    for (const [x, z, color] of [
      [-0.24, 0.06, P.mustard],
      [0, -0.1, P.plasticRed],
      [0.24, 0.08, P.teal],
    ] as const) {
      m.cyl([0.02, 0.012, 0.8], [x, 0, z], P.bright, { seg: 8 });
      m.box([0.26, 0.18, 0.02], [x + 0.13, 0.6, z], color, { bend: 0.02 });
    }
  },
};

const LENGTH: Record<string, number> = { stick: 0.55, bat: 0.7, longpole: 1.25, rebar: 0.72, pipegrip: 0.78 };
export const handleLength = (id: string): number => LENGTH[id] ?? 0.6;

/** Weapon parts. Handles grow along +y; heads are drawn from the tip of the handle. */
export const PART_MODELS: Readonly<Record<string, Draw>> = {
  stick: (m) => {
    m.cyl([0.026, 0.03, 0.62], [0, -0.08, 0], P.log, { seg: 7, bend: 0.004 });
  },
  bat: (m) => {
    m.cyl([0.055, 0.026, 0.8], [0, -0.1, 0], P.plankPale, { seg: 10 });
    m.cyl([0.036, 0.036, 0.03], [0, -0.12, 0], P.plank);
  },
  longpole: (m) => {
    m.cyl([0.026, 0.028, 1.5], [0, -0.25, 0], P.log, { seg: 7 });
    for (const y of [0.2, 0.95]) m.ring(0.03, 0.012, [0, y, 0], P.rope, { rx: HALF, seg: 8 });
  },
  rebar: (m) => {
    m.cyl([0.026, 0.026, 0.84], [0, -0.12, 0], P.rust, { seg: 7 });
    for (let i = 0; i < 8; i++) m.ring(0.026, 0.006, [0, 0.1 + i * 0.075, 0], P.rust, { rx: HALF + 0.3, seg: 7 });
    m.cyl([0.034, 0.034, 0.2], [0, -0.1, 0], P.clothDark, { seg: 8 });
  },
  pipegrip: (m) => {
    m.cyl([0.034, 0.034, 0.9], [0, -0.12, 0], P.steel, { seg: 10 });
    m.cyl([0.042, 0.042, 0.24], [0, -0.1, 0], P.clothRed, { seg: 10 });
    m.cyl([0.044, 0.044, 0.06], [0, 0.72, 0], P.brass);
  },
  hammer: (m) => {
    m.box([0.24, 0.1, 0.1], [0.02, -0.06, 0], P.steel);
    m.box([0.07, 0.12, 0.12], [0.15, -0.07, 0], P.bright);
    m.box([0.14, 0.05, 0.07], [-0.14, -0.03, 0], P.steel, { rz: 0.35 });
  },
  axe: (m) => {
    m.shape(
      [
        [0, 0.05],
        [0.2, 0.15],
        [0.25, 0],
        [0.2, -0.17],
        [0, -0.05],
        [-0.07, -0.04],
        [-0.07, 0.04],
      ],
      0.035,
      [0, -0.02, 0],
      P.bright,
    );
    m.box([0.12, 0.11, 0.07], [-0.01, -0.07, 0], P.rust);
  },
  crowbar: (m) => {
    m.tube(
      [
        [0, -0.15, 0],
        [0, 0.06, 0],
        [0.05, 0.16, 0],
        [0.15, 0.13, 0],
      ],
      0.026,
      P.red,
    );
    m.box([0.09, 0.015, 0.06], [0.18, 0.09, 0], P.bright, { rz: -0.6 });
  },
  pick: (m) => {
    m.tube(
      [
        [-0.34, -0.12, 0],
        [-0.14, 0.01, 0],
        [0.14, 0.01, 0],
        [0.34, -0.12, 0],
      ],
      0.032,
      P.steel,
    );
    m.box([0.12, 0.1, 0.09], [0, -0.05, 0], P.rust);
  },
  shovel: (m) => {
    m.shape([[-0.15, -0.02], [0.15, -0.02], [0.155, 0.2], [0.09, 0.32], [0, 0.37], [-0.09, 0.32], [-0.155, 0.2]], 0.02, [0, 0, 0], P.bright, { rx: 0.12, ry: -0.5 });
    m.box([0.32, 0.025, 0.04], [0, -0.03, 0], P.steel, { ry: -0.5 });
    m.cyl([0.03, 0.036, 0.22], [0, -0.16, 0], P.rust, { seg: 8 });
  },
  machete: (m) => {
    m.shape(
      [
        [-0.03, -0.1],
        [0.035, -0.1],
        [0.085, 0.36],
        [0.05, 0.52],
        [-0.03, 0.44],
      ],
      0.014,
      [0, 0, 0],
      P.bright,
    );
    m.box([0.12, 0.03, 0.05], [0, -0.13, 0], P.brass);
  },
  spikes: (m) => {
    m.cyl([0.06, 0.055, 0.3], [0, -0.18, 0], P.plank, { seg: 9 });
    for (let i = 0; i < 12; i++) m.at([0, -0.14 + (i % 4) * 0.075, 0], () => m.cyl([0.002, 0.011, 0.13], [0, 0.03, 0], P.bright, { seg: 5 }), { rx: HALF, ry: i * 1.35 });
  },
  mace: (m) => {
    m.rock(0.15, [0, 0.03, 0], P.concrete, { sy: 0.95 });
    m.ring(0.13, 0.018, [0, 0.03, 0], P.rope, { seg: 10 });
    m.ring(0.13, 0.018, [0, 0.03, 0], P.rope, { ry: HALF, seg: 10 });
  },
  sawblade: (m) => {
    sawDisc(m, 0.21);
    m.box([0.08, 0.2, 0.06], [0, -0.2, 0], P.mustard);
  },
  sign: (m) => {
    m.cyl([0.24, 0.24, 0.025], [0, 0.05, 0], P.red, { rx: HALF, seg: 8 });
    m.box([0.3, 0.07, 0.035], [0, 0.03, 0], P.cream);
  },
  shotnail: (m) => {
    m.box([0.03, 0.5, 0.03], [0, -0.25, 0], P.amber, { bevel: 0.004 });
  },
  shotbolt: (m) => {
    m.cyl([0.02, 0.02, 0.6], [0, -0.3, 0], P.plankPale, { seg: 6 });
    m.cyl([0.002, 0.045, 0.12], [0, 0.3, 0], P.bright, { seg: 5 });
    m.box([0.12, 0.12, 0.012], [0, -0.32, 0], P.clothRed, { bevel: 0.002 });
  },
  // `none` and `bare` are empty slots: a tiny stick keeps the geometry valid.
  none: (m) => {
    m.box([0.01, 0.01, 0.01], [0, -0.05, 0], P.dark, { bevel: 0.001 });
  },
  tape: (m) => {
    m.cyl([0.043, 0.043, 0.16], [0, -0.06, 0], P.clothCream, { seg: 9 });
  },
  barbs: (m) => {
    for (let i = 0; i < 4; i++) m.ring(0.065, 0.007, [0, -0.32 + i * 0.05, 0], P.steel, { rx: HALF + 0.35, seg: 9 });
    for (let i = 0; i < 7; i++) m.box([0.17, 0.008, 0.008], [0, -0.32 + i * 0.026, 0], P.bright, { ry: i * 1.1, bevel: 0.001 });
  },
  ballast: (m) => {
    m.box([0.13, 0.13, 0.13], [0, -0.32, 0], P.concreteDark, { bend: 0.01 });
    m.ring(0.085, 0.014, [0, -0.26, 0], P.rope, { rx: HALF, seg: 8 });
  },
  torch: (m) => {
    m.cyl([0.06, 0.05, 0.15], [0, -0.3, 0], P.clothDark, { seg: 9 });
    m.ball(0.07, [0, -0.14, 0], P.ember, { sy: 1.2 });
  },
  tesla: (m) => {
    m.box([0.09, 0.15, 0.08], [0.05, -0.45, 0], P.mustard);
    for (let i = 0; i < 4; i++) m.ring(0.05, 0.01, [0, -0.27 + i * 0.045, 0], P.copper, { rx: HALF, seg: 10 });
    m.ball(0.025, [0.05, -0.27, 0.05], P.cyan);
    m.ball(0.03, [0, -0.08, 0.06], P.cyan);
  },
  engine: (m) => {
    m.box([0.14, 0.17, 0.12], [0.07, -0.42, 0], P.red);
    m.cyl([0.03, 0.03, 0.14], [0.16, -0.36, 0], P.steel, { rz: HALF, seg: 8 });
    m.tube(
      [
        [0.03, -0.3, 0.06],
        [0.03, -0.15, 0.09],
        [0, -0.08, 0.06],
      ],
      0.013,
      P.copper,
    );
  },
};

/** Ranged weapons: the barrel points towards +z, the grip is at the origin. */
export const RANGED_MODELS: Readonly<Record<string, Draw>> = {
  bare: (m) => {
    m.box([0.01, 0.01, 0.01], [0, 0.05, 0.05], P.dark, { bevel: 0.001 });
  },
  crossbow: (m) => {
    m.box([0.07, 0.07, 0.62], [0, 0.03, 0.22], P.plank);
    m.at([0, 0.08, 0.48], () => {
      for (const s of [-1, 1])
        m.tube(
          [
            [0, 0, 0],
            [s * 0.18, 0, -0.04],
            [s * 0.33, 0, -0.16],
          ],
          0.022,
          P.steel,
        );
      m.tube(
        [
          [-0.33, 0, -0.16],
          [0, 0, -0.26],
          [0.33, 0, -0.16],
        ],
        0.007,
        P.rope,
      );
    });
    m.box([0.014, 0.014, 0.44], [0, 0.115, 0.32], P.plankPale);
  },
  nailer: (m) => {
    m.box([0.1, 0.13, 0.3], [0, 0.02, 0.12], P.mustard);
    m.cyl([0.03, 0.03, 0.3], [0, -0.08 + 0.02, 0.38], P.black, { rx: HALF, seg: 9 });
    m.cyl([0.085, 0.085, 0.09], [0, -0.1, 0.16], P.dark, { rz: HALF, seg: 14 });
    m.cyl([0.04, 0.04, 0.2], [0, 0.13, 0.04], P.red, { rx: HALF });
  },
  scattergun: (m) => {
    for (const x of [-0.034, 0.034]) m.cyl([0.032, 0.032, 0.62], [x, -0.22, 0.4], P.steel, { rx: HALF, seg: 10 });
    m.box([0.11, 0.1, 0.2], [0, 0.02, 0.05], P.rust);
    m.box([0.1, 0.06, 0.2], [0, 0, 0.38], P.plankDark);
    m.ring(0.05, 0.012, [0, 0.09, 0.58], P.rope, { seg: 9 });
  },
  coilgun: (m) => {
    m.cyl([0.028, 0.028, 0.7], [0, -0.26, 0.42], P.bright, { rx: HALF, seg: 9 });
    for (let i = 0; i < 6; i++) m.ring(0.058, 0.016, [0, 0.09, 0.2 + i * 0.09], P.copper, { seg: 12 });
    m.box([0.12, 0.14, 0.24], [0, 0.01, 0.04], P.black);
    m.box([0.13, 0.05, 0.1], [0, 0.13, 0.04], P.cyan);
    m.tube(
      [
        [0.05, 0.1, 0.1],
        [0.1, 0.05, 0.3],
        [0.05, 0.08, 0.5],
      ],
      0.012,
      P.plasticRed,
    );
  },
  woodstock: (m) => {
    m.box([0.055, 0.12, 0.34], [0, -0.03, -0.2], P.plank, { rx: -0.16 });
    m.box([0.05, 0.16, 0.06], [0, -0.14, 0], P.plankDark, { rx: 0.3 });
  },
  frame: (m) => {
    m.box([0.03, 0.03, 0.36], [0, 0.05, -0.22], P.steel);
    m.box([0.03, 0.03, 0.34], [0, -0.06, -0.2], P.steel, { rx: 0.2 });
    m.box([0.035, 0.18, 0.03], [0, -0.08, -0.38], P.steel);
    m.box([0.045, 0.16, 0.055], [0, -0.14, 0], P.rubber, { rx: 0.3 });
  },
  padded: (m) => {
    m.box([0.07, 0.13, 0.32], [0, -0.03, -0.2], P.plankDark, { rx: -0.16 });
    m.box([0.09, 0.16, 0.1], [0, -0.07, -0.34], P.clothRed, { bevel: 0.03 });
    m.box([0.055, 0.16, 0.06], [0, -0.14, 0], P.canvas, { rx: 0.3 });
  },
  scope: (m) => {
    m.cyl([0.032, 0.032, 0.24], [0, 0.08, 0.1], P.black, { rx: HALF, seg: 12 });
    m.cyl([0.042, 0.042, 0.03], [0, 0.185, 0.22], P.pane, { rx: HALF, seg: 12 });
  },
  silencer: (m) => {
    m.cyl([0.05, 0.05, 0.26], [0, -0.045, 0.76], P.plasticGrey, { rx: HALF, seg: 12 });
  },
  drum: (m) => {
    m.cyl([0.1, 0.1, 0.1], [0, -0.17, 0.18], P.brass, { rx: HALF, seg: 16 });
  },
  incendiary: (m) => {
    m.cyl([0.035, 0.035, 0.2], [0.08, -0.08, 0.35], P.red, { rx: HALF });
    m.ball(0.022, [0.05, 0.05, 0.72], P.ember);
  },
};
