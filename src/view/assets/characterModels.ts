import type { ModelBuilder, Surface } from '../core/ModelBuilder';
import { skin } from '../core/ModelBuilder';
import { P } from './palette';
import type { Draw } from './wallModels';

const HALF = Math.PI / 2;
const DEAD = skin(0x8f9a7c);
const DEAD_DARK = skin(0x6f7a62, 0.9);
/** Quasi bianco: la tinta vera arriva per istanza, così ogni morto ha i suoi stracci. */
const RAG = { ...P.clothCream, color: 0xd8d2c4, wear: 1 };

/** Ogni pezzo ha l'origine nella propria articolazione; gli arti pendono verso -y. */
const limb =
  (length: number, top: number, bottom: number, s: Surface): Draw =>
  (m) => {
    m.cyl([top, bottom, length], [0, -length, 0], s, { seg: 9 });
    m.ball(top * 1.02, [0, 0, 0], s, { seg: 9 });
  };

function face(m: ModelBuilder, eye: Surface): void {
  for (const x of [-0.055, 0.055]) {
    m.ball(0.034, [x, 0.15, 0.105], P.ink, { seg: 8 });
    m.ball(0.017, [x, 0.15, 0.13], eye, { seg: 7 });
  }
}

export const CHARACTER_MODELS: Readonly<Record<string, Draw>> = {
  // ── Sopravvissuto ─────────────────────────────────────────
  'hero.hips': (m) => {
    m.box([0.32, 0.17, 0.21], [0, -0.08, 0], P.clothDark, { bevel: 0.04 });
    m.box([0.34, 0.05, 0.23], [0, 0.05, 0], P.plankDark);
    m.box([0.07, 0.06, 0.03], [0, 0.045, 0.115], P.brass);
    m.box([0.1, 0.11, 0.07], [0.17, -0.06, 0.03], P.canvas);
    m.box([0.09, 0.13, 0.07], [-0.17, -0.08, 0.03], P.canvas);
  },
  'hero.torso': (m) => {
    m.box([0.39, 0.43, 0.25], [0, 0, 0], P.clothGreen, { bevel: 0.07 });
    m.box([0.43, 0.2, 0.27], [0, 0.26, 0], P.clothGreen, { bevel: 0.08 });
    m.box([0.4, 0.14, 0.27], [0, -0.12, 0], P.clothGreen, { bevel: 0.03 });
    m.box([0.05, 0.4, 0.02], [0, 0, 0.13], P.brass);
    for (const x of [-0.12, 0.12]) {
      m.box([0.05, 0.44, 0.02], [x, 0.02, 0.135], P.plankDark);
      m.box([0.12, 0.1, 0.035], [x, 0.04, 0.135], P.canvas);
    }
    m.ring(0.13, 0.055, [0, 0.45, 0], P.clothRed, { rx: HALF, seg: 14 });
    m.box([0.11, 0.24, 0.03], [0.08, 0.22, 0.155], P.clothRed, { rz: 0.15 });
    m.box([0.34, 0.42, 0.18], [0, 0, -0.22], P.canvas, { bevel: 0.05 });
    m.box([0.26, 0.18, 0.08], [0, 0.03, -0.34], P.clothBlue, { bevel: 0.03 });
    m.cyl([0.075, 0.075, 0.42], [0, 0.25, -0.24], P.clothRed, { rz: HALF, seg: 12 });
    m.cyl([0.05, 0.05, 0.16], [0.21, 0.02, -0.24], P.steel, { seg: 10 });
    m.box([0.16, 0.07, 0.18], [-0.23, 0.37, 0], P.rust, { rz: 0.35 });
  },
  'hero.head': (m) => {
    m.ball(0.145, [0, 0.14, 0], P.clothGreen, { sy: 1.1 });
    m.ball(0.165, [0, 0.15, -0.03], P.clothGreen, { sy: 1.12 });
    m.box([0.2, 0.17, 0.1], [0, 0.03, 0.09], P.rubber, { bevel: 0.045 });
    for (const x of [-0.055, 0.055]) {
      m.cyl([0.05, 0.05, 0.04], [x, 0.145, 0.125], P.dark, { rx: HALF, seg: 14 });
      m.cyl([0.038, 0.038, 0.045], [x, 0.145, 0.127], P.amber, { rx: HALF, seg: 14 });
    }
    m.cyl([0.05, 0.058, 0.09], [0, -0.01, 0.17], P.steel, { rx: HALF, seg: 12 });
    m.cyl([0.04, 0.04, 0.07], [0.1, -0, 0.1], P.mustard, { rz: 1.1, seg: 10 });
  },
  'hero.upperarm': limb(0.25, 0.075, 0.06, P.clothGreen),
  'hero.forearm': (m) => {
    m.cyl([0.062, 0.052, 0.2], [0, -0.2, 0], P.clothGreen, { seg: 9 });
    m.cyl([0.066, 0.06, 0.08], [0, -0.23, 0], P.plankDark, { seg: 9 });
    m.ball(0.058, [0, -0.28, 0], P.plankDark, { seg: 8 });
  },
  'hero.thigh': limb(0.34, 0.095, 0.075, P.clothDark),
  'hero.shin': (m) => {
    m.cyl([0.076, 0.062, 0.3], [0, -0.3, 0], P.clothDark, { seg: 9 });
    m.box([0.12, 0.13, 0.05], [0, -0.08, 0.06], P.rust);
    m.box([0.125, 0.12, 0.24], [0, -0.38, 0.04], P.bark, { bevel: 0.03 });
    m.box([0.13, 0.035, 0.26], [0, -0.4, 0.045], P.ink);
  },

  // ── Non morti ─────────────────────────────────────────────
  'zombie.hips': (m) => {
    m.box([0.3, 0.17, 0.2], [0, -0.08, 0], RAG, { bevel: 0.04 });
  },
  'zombie.torso0': (m) => {
    m.box([0.36, 0.44, 0.22], [0, 0, 0], RAG, { bevel: 0.06, bend: 0.012 });
    m.box([0.38, 0.1, 0.24], [0, -0.08, 0], RAG, { bend: 0.03 });
    m.cyl([0.055, 0.065, 0.1], [0, 0.42, 0.01], DEAD, { seg: 8 });
    m.box([0.12, 0.16, 0.02], [0.07, 0.1, 0.108], DEAD_DARK, { rz: 0.3 });
  },
  'zombie.torso1': (m) => {
    m.box([0.34, 0.24, 0.21], [0, 0.2, 0], RAG, { bevel: 0.06, bend: 0.015 });
    m.box([0.25, 0.24, 0.15], [0, -0.02, 0], DEAD_DARK, { bevel: 0.05 });
    for (let i = 0; i < 4; i++)
      m.tube(
        [
          [-0.13, 0.05 + i * 0.05, 0.02],
          [0, 0.03 + i * 0.05, 0.11],
          [0.13, 0.05 + i * 0.05, 0.02],
        ],
        0.013,
        P.clothCream,
        8,
      );
    m.cyl([0.055, 0.065, 0.1], [0, 0.42, 0.01], DEAD, { seg: 8 });
  },
  'zombie.torso2': (m) => {
    m.box([0.38, 0.46, 0.24], [0, -0.03, 0], RAG, { bevel: 0.07 });
    m.box([0.08, 0.3, 0.02], [0, 0.1, 0.125], P.clothRed, { rz: 0.12 });
    for (const x of [-0.13, 0.13]) m.box([0.12, 0.36, 0.025], [x, 0.04, 0.125], RAG, { rz: x });
    m.cyl([0.055, 0.065, 0.1], [0, 0.42, 0.01], DEAD, { seg: 8 });
  },
  'zombie.head0': (m) => {
    m.ball(0.14, [0, 0.14, 0], DEAD, { sy: 1.12 });
    m.box([0.16, 0.08, 0.14], [0, -0.02, 0.045], DEAD, { bevel: 0.03 });
    m.box([0.11, 0.045, 0.03], [0, 0.03, 0.12], P.ink);
    for (let i = 0; i < 4; i++) m.box([0.014, 0.025, 0.012], [-0.036 + i * 0.024, 0.05, 0.134], P.paper, { bevel: 0.002 });
    face(m, P.amber);
    m.ball(0.145, [0, 0.19, -0.03], P.clothDark, { sy: 0.85, bend: 0.012 });
  },
  'zombie.head1': (m) => {
    m.ball(0.14, [0, 0.14, 0], DEAD, { sy: 1.15 });
    m.box([0.15, 0.08, 0.13], [0.02, -0.04, 0.05], DEAD, { bevel: 0.03, rz: 0.15 });
    m.box([0.1, 0.06, 0.03], [0.01, 0.02, 0.12], P.ink);
    face(m, P.amber);
    m.rock(0.06, [-0.09, 0.24, 0.05], P.brick);
    m.box([0.02, 0.05, 0.02], [0, 0.09, 0.14], P.ink);
  },
  'zombie.head2': (m) => {
    m.ball(0.14, [0, 0.14, 0], DEAD_DARK, { sy: 1.12 });
    m.box([0.16, 0.08, 0.14], [0, -0.02, 0.045], DEAD, { bevel: 0.03 });
    face(m, P.amber);
    m.cyl([0.13, 0.16, 0.1], [0, 0.2, 0], P.mustard, { seg: 14 });
    m.ball(0.13, [0, 0.29, 0], P.mustard, { sy: 0.45 });
    m.box([0.28, 0.02, 0.14], [0, 0.2, 0.12], P.mustard);
  },
  'zombie.upperarm': (m) => {
    m.cyl([0.068, 0.052, 0.17], [0, -0.17, 0], RAG, { seg: 8, bend: 0.008 });
    m.cyl([0.046, 0.042, 0.26], [0, -0.26, 0], DEAD, { seg: 8 });
    m.ball(0.07, [0, 0, 0], RAG, { seg: 8 });
  },
  'zombie.forearm': (m) => {
    m.cyl([0.044, 0.034, 0.24], [0, -0.24, 0], DEAD, { seg: 8 });
    m.box([0.07, 0.09, 0.035], [0, -0.32, 0], DEAD_DARK);
    for (let i = 0; i < 4; i++) m.box([0.013, 0.08, 0.013], [-0.028 + i * 0.019, -0.39, 0.01 * (i % 2)], DEAD_DARK, { rx: -0.25, bevel: 0.003 });
  },
  'zombie.thigh': limb(0.34, 0.085, 0.065, RAG),
  'zombie.shin': (m) => {
    m.cyl([0.066, 0.06, 0.2], [0, -0.2, 0], RAG, { seg: 8, bend: 0.01 });
    m.cyl([0.045, 0.042, 0.16], [0, -0.34, 0], DEAD_DARK, { seg: 8 });
    m.box([0.11, 0.09, 0.22], [0, -0.4, 0.035], P.bark, { bevel: 0.03 });
  },
  'brute.torso': (m) => {
    m.box([0.5, 0.46, 0.34], [0, 0, 0], DEAD_DARK, { bevel: 0.13 });
    m.box([0.58, 0.24, 0.36], [0, 0.24, -0.02], DEAD, { bevel: 0.11 });
    m.box([0.52, 0.2, 0.36], [0, -0.08, 0], RAG, { bend: 0.02 });
    m.box([0.2, 0.3, 0.04], [0.1, 0.12, 0.17], P.rust, { rz: 0.2 });
    m.box([0.26, 0.1, 0.26], [-0.27, 0.4, 0], P.steel, { rz: 0.3 });
    for (let i = 0; i < 3; i++) m.cyl([0.002, 0.035, 0.18], [-0.32 + i * 0.07, 0.47, 0], P.bright, { seg: 6, rz: 0.3 });
    m.tube(
      [
        [-0.26, 0.42, 0.14],
        [0, 0.12, 0.21],
        [0.26, -0.05, 0.14],
      ],
      0.028,
      P.steel,
    );
  },
  'screamer.head': (m) => {
    m.ball(0.15, [0, 0.16, 0], DEAD, { sy: 1.25 });
    m.box([0.14, 0.2, 0.1], [0, -0.1, 0.06], DEAD_DARK, { bevel: 0.03 });
    m.ball(0.075, [0, 0, 0.1], P.lampRed, { sy: 1.4 });
    face(m, P.lampRed);
    for (let i = 0; i < 12; i++) m.at([0, 0.24, -0.05], () => m.box([0.022, 0.34, 0.01], [0, -0.32, 0.1], P.clothCream, { bevel: 0.002 }), { rx: 0.25, ry: i * 0.34 + 1.2 });
  },
  /** Tuta da elettricista, matasse di cavo a tracolla e tronchesi sulla schiena. */
  'saboteur.torso': (m) => {
    m.box([0.35, 0.45, 0.22], [0, -0.02, 0], P.mustard, { bevel: 0.06 });
    for (const y of [0.02, 0.2]) m.box([0.37, 0.05, 0.235], [0, y, 0], P.bright);
    m.box([0.38, 0.07, 0.25], [0, -0.1, 0], P.plankDark);
    for (const x of [-0.15, 0, 0.14]) m.box([0.07, 0.12, 0.05], [x, -0.16, 0.13], P.canvas);
    m.tube([[-0.17, 0.4, 0.1], [0, 0.18, 0.17], [0.18, -0.02, 0.12]], 0.032, P.copper);
    m.tube([[-0.17, 0.4, -0.08], [0, 0.18, -0.17], [0.18, -0.02, -0.12]], 0.032, P.copper);
    m.cyl([0.018, 0.018, 0.6], [-0.05, 0.02, -0.17], P.red, { rz: 0.5, seg: 7 });
    m.cyl([0.018, 0.018, 0.6], [0.05, 0.02, -0.17], P.red, { rz: 0.35, seg: 7 });
    m.cyl([0.055, 0.065, 0.1], [0, 0.42, 0.01], DEAD, { seg: 8 });
  },
  'saboteur.head': (m) => {
    m.ball(0.14, [0, 0.14, 0], DEAD, { sy: 1.12 });
    m.box([0.24, 0.25, 0.07], [0, 0.11, 0.12], P.dark, { bevel: 0.03 });
    m.box([0.16, 0.055, 0.03], [0, 0.16, 0.155], P.cyan);
    m.ball(0.155, [0, 0.2, -0.02], P.mustard, { sy: 0.8 });
    m.box([0.3, 0.02, 0.12], [0, 0.21, 0.1], P.mustard);
  },
  /** Ventre teso che traspare: da lontano si deve capire che scoppia. */
  'bloated.torso': (m) => {
    m.ball(0.37, [0, 0.06, 0.09], DEAD, { sy: 0.95 });
    m.ball(0.25, [0, 0.33, 0], DEAD_DARK, { sy: 0.7 });
    m.box([0.5, 0.12, 0.42], [0, -0.18, 0.03], P.clothDark, { bevel: 0.06 });
    for (const [x, y, z, r] of [[0.16, 0.16, 0.36, 0.075], [-0.14, 0.02, 0.4, 0.09], [-0.25, 0.22, 0.2, 0.065], [0.27, -0.02, 0.24, 0.07], [0.02, 0.27, 0.34, 0.055], [0.1, 0.15, -0.24, 0.08], [-0.16, 0.05, -0.2, 0.065]]) m.ball(r, [x, y, z], P.pus, { seg: 10 });
    m.box([0.13, 0.3, 0.05], [0.27, 0.18, -0.02], P.clothBlue, { rz: 0.35, bend: 0.02 });
    m.box([0.13, 0.3, 0.05], [-0.27, 0.18, -0.02], P.clothBlue, { rz: -0.35, bend: 0.02 });
  },
  'bloated.head': (m) => {
    m.ball(0.13, [0, 0.12, 0], DEAD_DARK, { sy: 1 });
    m.ball(0.12, [0, 0.02, 0.05], DEAD, { sy: 0.7 });
    m.box([0.1, 0.05, 0.03], [0, 0.03, 0.15], P.ink);
    face(m, P.pus);
  },
  /** Lastre di carrozzeria imbullonate addosso. */
  'colossus.torso': (m) => {
    m.box([0.52, 0.5, 0.36], [0, -0.02, 0], DEAD_DARK, { bevel: 0.13 });
    m.box([0.62, 0.26, 0.4], [0, 0.24, -0.02], P.dark, { bevel: 0.08 });
    m.box([0.5, 0.34, 0.06], [0, 0.1, 0.2], P.rust, { bevel: 0.02 });
    m.box([0.22, 0.4, 0.05], [-0.12, 0.08, 0.235], P.olive, { rz: 0.12 });
    m.box([0.46, 0.4, 0.06], [0, 0.12, -0.21], P.red, { bevel: 0.02 });
    for (const x of [-0.2, 0.2]) for (const y of [-0.02, 0.22]) m.cyl([0.022, 0.022, 0.04], [x, y, 0.24], P.bright, { rx: HALF, seg: 6 });
    for (const x of [-0.33, 0.33]) {
      m.box([0.24, 0.12, 0.34], [x, 0.4, 0], P.steel, { rz: x > 0 ? -0.3 : 0.3, bevel: 0.03 });
      for (const z of [-0.1, 0.02, 0.14]) m.cyl([0.002, 0.034, 0.2], [x * 1.02, 0.44, z], P.bright, { seg: 6 });
    }
    m.tube([[-0.28, 0.44, 0.16], [0, 0.06, 0.27], [0.28, -0.12, 0.16]], 0.03, P.steel);
  },
  'colossus.head': (m) => {
    m.cyl([0.15, 0.165, 0.27], [0, 0, 0.01], P.steel, { seg: 14 });
    m.cyl([0.155, 0.155, 0.03], [0, 0.26, 0.01], P.rust, { seg: 14 });
    m.box([0.2, 0.05, 0.06], [0, 0.15, 0.14], P.ink);
    for (const x of [-0.05, 0.05]) m.ball(0.022, [x, 0.175, 0.165], P.lampRed, { seg: 7 });
    for (const x of [-0.06, 0, 0.06]) m.box([0.014, 0.1, 0.03], [x, 0.03, 0.165], P.ink);
  },
  'colossus.upperarm': (m) => {
    m.cyl([0.085, 0.07, 0.25], [0, -0.25, 0], DEAD_DARK, { seg: 9 });
    m.cyl([0.1, 0.095, 0.16], [0, -0.2, 0], P.rust, { seg: 9 });
    m.ball(0.09, [0, 0, 0], P.steel, { seg: 9 });
  },
};
