import { arm, boot, fist, folds, leg, limb, neck, SIDES, sole, trunk } from './anatomy';
import { type Build, HUMAN } from './rig';
import { noise, ramp } from './sdf';
import type { Binding, Sculptor } from './Sculptor';
import { T } from './tones';

const HALF = Math.PI / 2;
export const HERO: Build = { ...HUMAN, shoulder: 0.215, neck: 0.35 };
const HIPS = 0.92;

/** Le falde davanti seguono le cosce, quella dietro il suo osso; in cintura stanno ferme. */
function coatTail(x: number, y: number, z: number): Binding {
  const free = ramp(HIPS + 0.05, HIPS - 0.32, y);
  if (z < 0.02) return ['hips', 'skirt', free];
  return ['hips', x > 0 ? 'thighL' : 'thighR', free * 0.92];
}
/** Spacchi: davanti, sui fianchi e dietro, più larghi verso l'orlo. */
const vents = (x: number, y: number, z: number): number => {
  const open = ramp(HIPS + 0.03, HIPS - 0.4, y);
  const front = z > 0 ? 0.03 + open * 0.05 - Math.abs(x) : -1;
  const side = 0.004 + open * 0.02 - Math.abs(z - 0.02);
  const hem = HIPS - 0.46 + noise(x * 14, z * 14, 4) * 0.035 - y;
  return Math.max(front, side, hem);
};

function clothes(s: Sculptor): void {
  s.layer(T.trousers, { cell: 0.021, relief: folds(0.009), soft: 0.03 }, (c) => {
    c.on('hips').ball([0, -0.02, 0], [0.155, 0.12, 0.125]);
    for (const side of SIDES) leg(c, side, HERO, 1.18, 0.014);
  });
  s.layer(T.coat, { cell: 0.0195, blend: 0.045, relief: folds(0.01, 0.8), soft: 0.035 }, (c) => {
    trunk(c, { limbs: 1, chest: 1.2, belly: 1.06 }, 0.022);
    for (const side of SIDES) {
      arm(c, side, HERO, 1.2, 0.013);
      // Polsini risvoltati.
      c.on(limb('fore', side)).limb([0, -0.15, 0], [0, -0.2, 0], 0.05, 0.053);
    }
  });
  s.layer(T.coat, { cell: 0.017, torn: vents, bind: coatTail }, (c) => {
    c.on('hips').flare([0, 0.07, 0], { top: 0.168, bottom: 0.27, height: 0.56, thick: 0.03, deep: 0.86, drape: 0.02 });
  });
  s.layer(T.coatDark, { cell: 0.017, blend: 0.03, relief: folds(0.004) }, (c) => {
    // Bavero alzato e falda di tempesta sulle spalle.
    c.on('chest').hoop([0, 0.285, -0.012], 0.105, 0.03, 0.95, { rx: 0.25 });
    for (const side of SIDES) c.ball([side * 0.1, 0.235, -0.03], [0.115, 0.055, 0.105], { rz: -side * 0.42 });
  });
}

function hood(s: Sculptor): void {
  s.layer(T.coatDark, { cell: 0.0145, blend: 0.05, crisp: 0.014, relief: folds(0.006, 0.9), soft: 0.04 }, (c) => {
    c.on('head').ball([0, 0.135, -0.018], [0.122, 0.135, 0.135]).ball([0, 0.2, -0.085], [0.07, 0.07, 0.08]).limb([0, 0.05, -0.06], [0, -0.03, -0.06], 0.1, 0.105);
    c.on('chest').ball([0, 0.29, -0.05], [0.13, 0.06, 0.1]);
    // Orlo rinforzato attorno al viso.
    c.on('head').hoop([0, 0.112, 0.082], 0.092, 0.017, 1.18, { rx: HALF - 0.1 });
    c.carve(() => { c.on('head').ball([0, 0.1, 0.125], [0.082, 0.102, 0.125]); });
  });
  s.layer(T.scarf, { cell: 0.017, blend: 0.028, relief: folds(0.008, 1.5), soft: 0.03 }, (c) => {
    c.on('chest').hoop([0, 0.335, 0.012], 0.098, 0.036, 1.05, { rx: 0.22 }).hoop([0, 0.29, 0.02], 0.112, 0.034, 1.05, { rx: 0.34, rz: 0.12 });
    c.limb([0.06, 0.27, 0.12], [0.085, 0.1, 0.165], 0.036, 0.042, 0.5);
  });
  // Il capo della sciarpa vola dietro la spalla.
  s.layer(T.scarf, { cell: 0.017, relief: folds(0.006, 1.2), torn: (x, y, z) => 1.03 + noise(x * 40, z * 9, 2) * 0.03 - y, bind: (_x, y) => ['chest', 'tail', ramp(1.46, 1.36, y)] }, (c) => {
    c.on('tail').limb([0.13, 0.02, 0.02], [0.17, -0.42, -0.1], 0.036, 0.055, 0.42);
  });
}

function mask(s: Sculptor): void {
  s.layer(T.rubber, { cell: 0.013, blend: 0.022, crisp: 0.01, soft: 0 }, (c) => {
    c.on('head').ball([0, 0.13, -0.005], [0.085, 0.1, 0.095]).ball([0, 0.075, 0.045], [0.066, 0.075, 0.062]).limb([0, 0.04, 0.08], [0, 0.025, 0.125], 0.038, 0.034);
    for (const side of SIDES) c.limb([side * 0.038, 0.112, 0.06], [side * 0.041, 0.112, 0.09], 0.037, 0.034);
  });
  s.fix('head', (m) => {
    for (const side of SIDES) {
      m.at([side * 0.042, 0.112, 0.128], () => {
        m.ring(0.032, 0.0065, [0, 0, 0.004], T.brass, { seg: 18 });
        m.ball(0.031, [0, 0, -0.002], T.lens, { seg: 12, sz: 0.4 });
      }, { ry: side * 0.2 });
      m.cyl([0.031, 0.033, 0.042], [side * 0.06, 0.012, 0.105], T.steel, { rx: HALF - 0.35, rz: -side * 0.8, seg: 14 });
      m.cyl([0.026, 0.026, 0.006], [side * 0.075, 0.008, 0.125], T.hazard, { rx: HALF - 0.35, rz: -side * 0.8, seg: 14 });
    }
    m.cyl([0.022, 0.027, 0.03], [0, 0.01, 0.142], T.dark, { rx: HALF + 0.2, seg: 12 });
  });
}

function extremities(s: Sculptor): void {
  s.layer(T.glove, { cell: 0.012, blend: 0.012, soft: 0.02 }, (c) => {
    for (const side of SIDES) {
      fist(c, side, 1.12);
      c.on(limb('fore', side)).limb([0, -0.2, 0], [0, -0.25, 0], 0.043, 0.034);
    }
  });
  s.layer(T.boot, { cell: 0.0155, blend: 0.025, relief: (_x, y, z) => -Math.max(0, Math.sin(y * 120)) * 0.003 * ramp(0.1, 0.16, y) * Number(z > 0), soft: 0.025 }, (c) => { for (const side of SIDES) boot(c, side, 0.21, 1.1); });
  s.layer(T.sole, { cell: 0.017, soft: 0 }, (c) => { for (const side of SIDES) sole(c, side, 1.12); });
}

function armour(s: Sculptor): void {
  // Spallaccio ricavato da un cartello stradale: tre lame sovrapposte, legate con una cinghia.
  s.layer(T.hazard, { cell: 0.0125, crisp: 0.004, blend: 0.006, soft: 0 }, (c) => {
    c.on('armR').slab([-0.05, 0.075, 0], [0.085, 0.013, 0.1], 0.011, { rz: 0.62 }).slab([-0.108, 0.0, 0], [0.013, 0.062, 0.106], 0.011, { rz: -0.16 }).slab([-0.104, -0.095, 0], [0.012, 0.058, 0.092], 0.011, { rz: 0.1 });
  });
  s.fix('armR', (m) => {
    for (const z of [-0.055, 0.005, 0.065]) m.box([0.006, 0.085, 0.026], [-0.119, -0.045, z], T.black, { rz: -0.16, rx: 0.5, bevel: 0.002 });
    for (const z of [-0.08, 0.08]) m.cyl([0.01, 0.01, 0.014], [-0.112, -0.105, z], T.steel, { rz: HALF, seg: 6 });
    m.ring(0.068, 0.01, [0, -0.13, 0], T.hideDark, { rx: HALF });
  });
  for (const side of SIDES) {
    s.fix(limb('shin', side), (m) => {
      m.box([0.095, 0.12, 0.028], [0, -0.055, 0.056], T.rust, { bevel: 0.012 });
      m.box([0.06, 0.07, 0.022], [0, -0.03, 0.07], T.steel, { bevel: 0.01 });
      for (const y of [-0.045, 0.03]) m.ring(0.058, 0.008, [0, y, 0.002], T.hideDark, { rx: HALF });
    });
  }
}

function harness(s: Sculptor): void {
  s.layer(T.hide, { cell: 0.0155, soft: 0.02 }, (c) => {
    c.on('hips').hoop([0, 0.085, 0.005], 0.163, 0.02, 0.84);
    for (const side of SIDES) c.on('chest').limb([side * 0.115, 0.285, 0.05], [side * 0.108, 0.14, 0.152], 0.024, 0.024, 0.7).limb([side * 0.108, 0.14, 0.152], [side * 0.12, -0.06, 0.125], 0.024, 0.024, 0.7);
    c.on('chest').limb([-0.1, 0.09, 0.156], [0.1, 0.09, 0.156], 0.018, 0.018, 0.7);
  });
  s.fix('hips', (m) => {
    m.box([0.06, 0.045, 0.016], [0, 0.063, 0.15], T.brass, { bevel: 0.006 });
    m.box([0.075, 0.09, 0.05], [0.12, 0.01, 0.105], T.hide, { ry: 0.75, bevel: 0.014 });
    m.box([0.07, 0.03, 0.055], [0.12, 0.075, 0.106], T.hideDark, { ry: 0.75, bevel: 0.01 });
    m.box([0.07, 0.085, 0.05], [-0.125, 0.012, 0.1], T.pack, { ry: -0.8, bevel: 0.014 });
    // Chiave inglese infilata nella cintura, dietro.
    m.cyl([0.012, 0.012, 0.2], [-0.14, -0.1, -0.075], T.steel, { rz: 0.12, seg: 8 });
    m.box([0.055, 0.045, 0.018], [-0.152, 0.09, -0.075], T.steel, { rz: 0.12 });
  });
  s.fix('chest', (m) => {
    // Abbottonatura dello spolverino.
    m.box([0.034, 0.3, 0.012], [0.012, -0.1, 0.138], T.coatDark, { bevel: 0.004, rx: 0.06 });
    for (let i = 0; i < 4; i++) m.cyl([0.009, 0.009, 0.008], [0.014, -0.075 + i * 0.07, 0.146 + i * 0.003], T.brass, { rx: HALF, seg: 8 });
    m.box([0.024, 0.032, 0.012], [0, 0.074, 0.17], T.brass, { bevel: 0.005 });
    m.cyl([0.027, 0.022, 0.06], [0.108, 0.125, 0.18], T.steel, { seg: 12 });
    m.box([0.06, 0.09, 0.034], [-0.108, 0.1, 0.175], T.dark, { bevel: 0.008 });
    m.cyl([0.004, 0.004, 0.12], [-0.13, 0.18, 0.172], T.dark, { seg: 5 });
  });
  s.fix('chest', (m) => { m.cyl([0.021, 0.021, 0.008], [0.108, 0.15, 0.208], T.lamp, { rx: HALF, seg: 12 }); }, 'lamp');
}

function backpack(s: Sculptor): void {
  s.layer(T.pack, { cell: 0.019, blend: 0.025, crisp: 0.01, relief: folds(0.005, 0.7), soft: 0 }, (c) => {
    c.on('chest').slab([0, 0.06, -0.215], [0.145, 0.19, 0.085], 0.05).slab([0, 0.0, -0.3], [0.1, 0.085, 0.045], 0.03);
    for (const side of SIDES) c.slab([side * 0.15, -0.01, -0.21], [0.04, 0.085, 0.055], 0.025);
    c.ball([0, 0.225, -0.205], [0.148, 0.05, 0.1]);
  });
  s.layer(T.roll, { cell: 0.017, relief: folds(0.004, 1.4), soft: 0 }, (c) => { c.on('chest').limb([-0.185, 0.292, -0.2], [0.185, 0.292, -0.2], 0.064, 0.064); });
  s.fix('chest', (m) => {
    for (const x of [-0.1, 0.1]) {
      m.ring(0.069, 0.009, [x, 0.292, -0.2], T.hideDark, { ry: HALF, seg: 16 });
      m.box([0.022, 0.32, 0.012], [x * 0.75, -0.1, -0.306], T.hideDark, { bevel: 0.004 });
      m.box([0.03, 0.026, 0.012], [x * 0.75, 0.095, -0.314], T.brass, { bevel: 0.004 });
    }
    // Gavetta, borraccia e corda appese di lato.
    m.cyl([0.045, 0.045, 0.13], [0.205, -0.08, -0.2], T.steel, { seg: 14 });
    m.cyl([0.02, 0.026, 0.03], [0.205, 0.05, -0.2], T.dark, { seg: 10 });
    for (let i = 0; i < 3; i++) m.ring(0.058 - i * 0.004, 0.011, [-0.2 - i * 0.012, 0.0, -0.21], T.pack, { ry: HALF, seg: 16 });
    m.cyl([0.05, 0.05, 0.028], [0, -0.03, -0.348], T.rust, { rx: HALF, seg: 16 });
  });
}

/** Il sopravvissuto: spolverino, cappuccio, maschera antigas e tutto ciò che possiede sulla schiena. */
export function sculptHero(s: Sculptor): void {
  s.layer(T.shirt, { cell: 0.0225 }, (c) => neck(c, HERO, 0.062));
  clothes(s);
  hood(s);
  mask(s);
  extremities(s);
  armour(s);
  harness(s);
  backpack(s);
}
