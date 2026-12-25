import { arm, bloody, deadHead, folds, limb, most, rot, SIDES, tattered } from './anatomy';
import type { FigureDef } from './catalogue';
import { barefoot, type Body, chestBlood, hair, levels, mouthBlood, nakedBody, shoes, top, trousers } from './garments';
import { type Build, HUMAN } from './rig';
import { noise } from './sdf';
import type { Sculptor } from './Sculptor';
import { T } from './tones';

const HALF = Math.PI / 2;
/** Braccia lunghe, torace magro, testa protesa: si riconosce da come sta. */
const RUNNER: Build = { ...HUMAN, upper: 0.31, fore: 0.3, thigh: 0.43, shin: 0.42, shoulder: 0.18, neck: 0.31, headForward: 0.07 };
const LEAN: Body = { build: RUNNER, limbs: 0.84, chest: 0.98, belly: 0.74, claws: 1.3 };

function vertebrae(s: Sculptor): void {
  s.layer(T.flesh, { cell: 0.014, blend: 0.02, dye: 'skin', soft: 0.03 }, (c) => {
    for (let i = 0; i < 6; i++) c.on('chest').ball([0, -0.02 + i * 0.05, -0.108 + Math.abs(i - 2) * 0.007], [0.014, 0.017, 0.024]);
    for (let i = 0; i < 3; i++) c.on('spine').ball([0, 0.02 + i * 0.045, -0.078 - i * 0.008], [0.013, 0.016, 0.022]);
    // Costole che tendono la pelle.
    for (const side of SIDES) for (let i = 0; i < 4; i++) c.on('chest').limb([side * 0.142, 0.12 - i * 0.042, 0.0], [side * 0.075, 0.085 - i * 0.042, 0.094], 0.0105, 0.0095);
  });
}

function sprinter(s: Sculptor): void {
  nakedBody(s, { ...LEAN, gore: most(mouthBlood(RUNNER, 1.3), chestBlood(RUNNER, 0, 0.2)) });
  vertebrae(s);
  trousers(s, LEAN, { hems: [0.55, 0.5], loose: 0.02, belt: false });
  barefoot(s, 1.05);
  deadHead(s, { size: 1.05, gaunt: 1 }, mouthBlood(RUNNER, 1.4), T.redAmber);
  hair(s, 1.05, 0.05);
}

/** Atleta: la felpa della tuta a brandelli, strisce chiare sulle gambe. */
function athlete(s: Sculptor): void {
  nakedBody(s, { ...LEAN, gore: mouthBlood(RUNNER, 1.3) });
  vertebrae(s);
  top(s, LEAN, { sleeves: [1.6, 0.5], hem: 1.08, jag: 0.16, holes: 0.42, open: 0.05, loose: 0.018 });
  trousers(s, LEAN, { hems: [0.2, 0.36], loose: 0.018 });
  shoes(s, 0.07, 1.02, T.trainer);
  deadHead(s, { size: 1.05, gaunt: 0.9 }, mouthBlood(RUNNER, 1.4), T.redAmber);
  hair(s, 1.05, 0.35);
}

/** Collo lunghissimo, mandibola slogata, una sacca che brilla in gola. */
const SCREAMER: Build = { ...HUMAN, neck: 0.43, headForward: 0.05, shoulder: 0.17, upper: 0.31, fore: 0.31, thigh: 0.44, shin: 0.42 };
function screamer(s: Sculptor): void {
  const body: Body = { build: SCREAMER, limbs: 0.76, chest: 0.86, belly: 0.72, claws: 1.45, neck: 0.043 };
  const { mouth, chest } = levels(SCREAMER);
  const blood = bloody([0, mouth - 0.12, 0.09], 0.32, 1);
  nakedBody(s, { ...body, gore: blood });
  // Camicia di forza sfilata: le cinghie pendono dalle maniche.
  top(s, body, { surface: T.gown, dye: 'none', sleeves: [1.75, 1.3], hem: 0.74, jag: 0.2, holes: 0.6, loose: 0.02, gore: blood });
  s.layer(T.hide, { cell: 0.0185, soft: 0.02 }, (c) => { c.on('chest').hoop([0, 0.06, 0], 0.146, 0.014, 0.78, { rz: 0.1 }).on('spine').hoop([0, 0.05, 0.004], 0.128, 0.014, 0.8, { rz: -0.08 }); });
  for (const side of SIDES) s.fix(limb('fore', side), (m) => m.tube([[0, -0.2, 0.04], [side * 0.02, -0.34, 0.06], [side * 0.05, -0.48, 0.02]], 0.011, T.hide, 10));
  s.layer(T.throat, { cell: 0.014, relief: (x, y, z) => noise(x * 45, y * 45, z * 45) * 0.006, soft: 0.03 }, (c) => { c.on('chest').ball([0, 0.335, 0.062], [0.05, 0.075, 0.04]); });
  s.layer(T.flesh, { cell: 0.0185, dye: 'skin', blend: 0.014, relief: rot(0.002), gore: blood, soft: 0.03 }, (c) => { for (let i = -2; i <= 2; i++) c.on('chest').limb([i * 0.027, 0.255, 0.075 - Math.abs(i) * 0.012], [i * 0.021, 0.42, 0.085 - Math.abs(i) * 0.012], 0.0085, 0.0075); });
  trousers(s, body, { hems: [0.4, 0.25], belt: false });
  barefoot(s, 1.08);
  deadHead(s, { size: 1.12, gaunt: 1 }, bloody([0, mouth, 0.08], 0.2, 1), T.redEye);
  s.fix('jaw', (m) => m.ball(0.036, [0, -0.012, 0.075], T.throat, { seg: 10, sy: 0.8 }));
  hair(s, 1.12, 0.42, chest * 0.3);
}

/** Elettricista: tuta, maschera da saldatore con la fessura accesa, cavi a tracolla, batteria sulla schiena. */
function saboteur(s: Sculptor): void {
  const body: Body = { build: HUMAN, limbs: 1.02, chest: 1.04, belly: 1 };
  nakedBody(s, body);
  s.layer(T.overall, { cell: 0.025, blend: 0.04, relief: folds(0.011), gore: chestBlood(HUMAN, 0.06, 0.2, 0.8), soft: 0.035, torn: tattered(0.13, 0.03, 0.72) }, (c) => {
    c.on('hips').ball([0, -0.015, 0], [0.158, 0.12, 0.125]).on('spine').ball([0, 0.06, 0.01], [0.145, 0.14, 0.112]).on('chest').ball([0, 0.1, 0], [0.182, 0.19, 0.13]);
    for (const side of SIDES) {
      c.on('chest').limb([side * 0.05, 0.27, -0.03], [side * 0.15, 0.235, -0.015], 0.062, 0.07);
      arm(c, side, HUMAN, 1.05, 0.016);
      c.on(limb('thigh', side)).limb([0, 0, 0], [0, -0.42, 0], 0.096, 0.07).on(limb('shin', side)).limb([0, 0, 0], [0, -0.34, 0], 0.068, 0.064);
    }
  });
  s.layer(T.band, { cell: 0.0185, soft: 0.015 }, (c) => {
    c.on('chest').hoop([0, 0.06, 0], 0.18, 0.018, 0.74);
    for (const side of SIDES) c.on(limb('fore', side)).hoop([0, -0.07, 0], 0.051, 0.014).on(limb('shin', side)).hoop([0, -0.1, 0], 0.062, 0.015);
  });
  for (const tilt of [0.62, 0.78]) s.layer(T.copper, { cell: 0.0185, soft: 0.04 }, (c) => { c.on('chest').hoop([0, 0.08, 0], 0.215, 0.017, 0.68, { rz: tilt }); });
  s.layer(T.rubber, { cell: 0.014, blend: 0.012, soft: 0.02 }, (c) => {
    for (const side of SIDES) c.on(limb('hand', side)).slab([0, -0.05, 0], [0.026, 0.055, 0.046], 0.02).limb([0, -0.1, 0.02], [-side * 0.02, -0.17, 0.028], 0.016, 0.012).limb([0, -0.1, -0.02], [-side * 0.02, -0.165, -0.022], 0.016, 0.012).limb([0, -0.03, 0.04], [-side * 0.01, -0.09, 0.07], 0.015, 0.012).on(limb('fore', side)).limb([0, -0.17, 0], [0, -0.25, 0], 0.05, 0.038);
  });
  shoes(s, 0.19, 1.1);
  s.layer(T.hood, { cell: 0.021, blend: 0.04, relief: folds(0.004), soft: 0.04 }, (c) => { c.on('head').ball([0, 0.125, -0.02], [0.105, 0.125, 0.115]).limb([0, 0.03, -0.02], [0, -0.05, -0.01], 0.085, 0.09); });
  s.layer(T.dark, { cell: 0.014, crisp: 0.005, blend: 0.02, soft: 0 }, (c) => {
    c.on('head').ball([0, 0.105, 0.035], [0.108, 0.145, 0.115]).slab([0, 0.02, 0.095], [0.06, 0.055, 0.045], 0.03);
    c.carve(() => { c.ball([0, 0.1, 0.0], [0.1, 0.16, 0.105]).slab([0, 0.12, -0.12], [0.2, 0.25, 0.12], 0.01); });
  });
  s.fix('head', (m) => {
    m.box([0.13, 0.062, 0.03], [0, 0.1, 0.132], T.steel, { bevel: 0.008 });
    m.box([0.104, 0.032, 0.02], [0, 0.115, 0.143], T.arc, { bevel: 0.004 });
    for (const side of SIDES) m.cyl([0.022, 0.022, 0.025], [side * 0.108, 0.12, 0.02], T.steel, { rz: HALF, seg: 10 });
  });
  s.fix('chest', (m) => {
    m.box([0.2, 0.24, 0.1], [0, -0.03, -0.215], T.black, { bevel: 0.015 });
    m.box([0.21, 0.04, 0.11], [0, 0.06, -0.215], T.hazard, { bevel: 0.006 });
    for (const x of [-0.06, 0.06]) { m.cyl([0.018, 0.018, 0.04], [x, 0.21, -0.215], T.brass, { seg: 10 }); m.ball(0.017, [x, 0.265, -0.215], T.arc, { seg: 8 }); }
    m.tube([[0.06, 0.24, -0.215], [0.2, 0.24, -0.14], [0.19, 0.08, 0.04], [0.09, 0.0, 0.13]], 0.011, T.red, 14);
    m.at([-0.13, 0.02, -0.29], () => {
      for (const x of [-0.02, 0.02]) m.cyl([0.012, 0.012, 0.44], [x, -0.2, 0], T.red, { rz: x * 3, seg: 7 });
      m.box([0.07, 0.09, 0.02], [0, 0.23, 0], T.steel, { bevel: 0.006 });
    }, { rz: 0.45 });
  });
  s.layer(T.hide, { cell: 0.02 }, (c) => { c.on('hips').hoop([0, 0.07, 0.004], 0.163, 0.021, 0.83); });
  s.fix('hips', (m) => {
    for (const x of [-0.13, 0.13]) m.box([0.08, 0.1, 0.05], [x, -0.04, 0.09], T.hide, { ry: x * 6, bevel: 0.012 });
    m.cyl([0.01, 0.01, 0.12], [0.15, 0.03, 0.1], T.red, { rz: -0.15, seg: 7 });
    m.cyl([0.01, 0.01, 0.1], [-0.12, 0.03, 0.12], T.hazard, { rz: 0.1, seg: 7 });
  });
}

export const RUNNERS: readonly FigureDef[] = [{ build: RUNNER, sculpt: sprinter }, { build: RUNNER, sculpt: athlete }];
export const SCREAMERS: readonly FigureDef[] = [{ build: SCREAMER, sculpt: screamer }];
export const SABOTEURS: readonly FigureDef[] = [{ build: HUMAN, sculpt: saboteur }];
