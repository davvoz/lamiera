import { bloody, deadHead, folds, limb, most, SIDES, tattered } from './anatomy';
import type { FigureDef } from './catalogue';
import { bandage, barefoot, type Body, chestBlood, hair, impaled, levels, mouthBlood, nakedBody, shoes, top, trousers } from './garments';
import { type Build, HUMAN } from './rig';
import { noise, ramp } from './sdf';
import type { Binding, Sculptor } from './Sculptor';
import { T } from './tones';

const HALF = Math.PI / 2;
const MAN: Body = { build: HUMAN, limbs: 0.98, chest: 1, belly: 0.98 };
const THIN: Build = { ...HUMAN, shoulder: 0.17, hipWidth: 0.095, neck: 0.33 };

/** Impiegato: camicia strappata, cravatta, una scarpa sola. */
function clerk(s: Sculptor): void {
  nakedBody(s, MAN);
  top(s, MAN, { sleeves: [1.9, 0.75], hem: 0.86, gore: most(mouthBlood(HUMAN), chestBlood(HUMAN, 0.05, 0.2)) });
  trousers(s, MAN, { hems: [0.11, 0.3] });
  s.layer(T.scarf, { cell: 0.0185, relief: folds(0.004), torn: tattered(1.08, 0.03, 0.8), soft: 0.03 }, (c) => {
    c.on('chest').ball([0, 0.262, 0.062], [0.021, 0.022, 0.018]).limb([0, 0.25, 0.075], [0.02, -0.06, 0.135], 0.018, 0.036, 0.45);
  });
  shoes(s, 0.07, 0.98, T.boot, [1]);
  barefoot(s, 1, [-1]);
  deadHead(s, { size: 1.14, gaunt: 0.3 }, mouthBlood(HUMAN));
  hair(s, 1.14, 0.3);
}

/** Scorticato: la gabbia toracica aperta, i jeans a brandelli. */
function flayed(s: Sculptor): void {
  const body: Body = { ...MAN, limbs: 0.88, belly: 0.8, chest: 0.98 };
  const { chest } = levels(HUMAN);
  const wound = bloody([0.03, chest - 0.08, 0.08], 0.26, 1);
  s.layer(T.rawFlesh, { cell: 0.025, relief: (x, y, z) => noise(x * 40, y * 40, z * 40) * 0.006 }, (c) => { c.on('spine').ball([0, 0.07, -0.015], [0.09, 0.13, 0.06]).on('chest').ball([0, 0.08, -0.02], [0.115, 0.14, 0.07]); });
  s.layer(T.flesh, { cell: 0.025, blend: 0.03, crisp: 0.012, dye: 'skin', relief: (x, y, z) => noise(x * 26, y * 26, z * 26) * 0.004, gore: most(wound, mouthBlood(HUMAN)), soft: 0.03 }, (c) => {
    c.on('hips').ball([0, -0.01, 0], [0.135, 0.11, 0.1]).on('spine').ball([0, 0.06, 0], [0.105, 0.13, 0.082]);
    c.on('chest').ball([0, 0.1, 0], [0.15, 0.17, 0.102]).limb([0, 0.24, -0.015], [0, 0.36, 0.008], 0.056, 0.048);
    for (const side of SIDES) c.on('chest').limb([side * 0.05, 0.27, -0.03], [side * 0.15, 0.235, -0.015], 0.045, 0.05);
    c.carve(() => { c.on('chest').ball([0.035, 0.03, 0.12], [0.115, 0.125, 0.12]).on('spine').ball([0.02, 0.07, 0.1], [0.085, 0.09, 0.09]); });
  });
  nakedBody(s, { ...body, chest: 0.55, belly: 0.55, gore: wound });
  s.fix('chest', (m) => {
    for (let i = 0; i < 5; i++) for (const side of SIDES) m.tube([[side * 0.05, 0.16 - i * 0.045, -0.06], [side * (0.132 - i * 0.006), 0.13 - i * 0.045, 0.01], [side * 0.1, 0.1 - i * 0.045, 0.08], [side * 0.018, 0.1 - i * 0.04, 0.106]], 0.0095, T.bone, 12);
    m.box([0.024, 0.17, 0.014], [0, -0.02, 0.1], T.bone, { bevel: 0.006 });
  });
  trousers(s, body, { hems: [0.42, 0.17], loose: 0.017 });
  barefoot(s);
  deadHead(s, { size: 1.13, gaunt: 1 }, most(mouthBlood(HUMAN), bloody([-0.06, 1.75, 0.02], 0.09, 1)));
}

/** Incappucciato: del viso restano gli occhi. */
function hooded(s: Sculptor): void {
  nakedBody(s, MAN);
  top(s, MAN, { surface: T.ragHeavy, sleeves: [2, 2], hem: 0.82, loose: 0.026, holes: 0.7 });
  s.layer(T.ragHeavy, { cell: 0.019, blend: 0.05, crisp: 0.014, dye: 'cloth', relief: folds(0.007), soft: 0.04, gore: mouthBlood(HUMAN, 0.6) }, (c) => {
    c.on('head').ball([0, 0.135, -0.02], [0.118, 0.132, 0.132]).limb([0, 0.05, -0.05], [0, -0.03, -0.045], 0.1, 0.105);
    c.on('chest').ball([0, 0.28, -0.05], [0.12, 0.055, 0.09]);
    c.carve(() => { c.on('head').ball([0, 0.09, 0.125], [0.076, 0.1, 0.115]); });
  });
  s.fix('chest', (m) => { for (const side of SIDES) m.tube([[side * 0.04, 0.27, 0.09], [side * 0.045, 0.18, 0.13], [side * 0.05, 0.08 + side * 0.02, 0.14]], 0.006, T.rag, 8); });
  trousers(s, MAN, { hems: [0.1, 0.1], loose: 0.02 });
  shoes(s, 0.08, 1.04, T.rubber);
  deadHead(s, { size: 1.1, gaunt: 0.6 }, mouthBlood(HUMAN));
}

/** Operaio: gilet ad alta visibilità ed elmetto. */
function labourer(s: Sculptor): void {
  const body: Body = { ...MAN, limbs: 1.08, chest: 1.1, belly: 1.12 };
  nakedBody(s, body);
  top(s, body, { sleeves: [1.7, 1.9], hem: 0.84, loose: 0.014 });
  top(s, body, { surface: T.vest, dye: 'none', sleeves: [0, 0], hem: 0.9, loose: 0.03, open: 0.035, gore: chestBlood(HUMAN, -0.08, 0.22) });
  s.layer(T.band, { cell: 0.02, relief: folds(0.004), torn: (x, _y, z) => (z > 0.02 ? 0.035 - Math.abs(x) : -1), soft: 0.03 }, (c) => { c.on('chest').hoop([0, 0.05, 0], 0.178, 0.022, 0.76).on('spine').hoop([0, 0.08, 0.005], 0.165, 0.022, 0.82); });
  trousers(s, body, { loose: 0.018 });
  shoes(s, 0.16, 1.1);
  deadHead(s, { size: 1.14, gaunt: 0 }, mouthBlood(HUMAN));
  s.layer(T.hazard, { cell: 0.0185, crisp: 0.006, blend: 0.012, soft: 0 }, (c) => {
    c.on('head').ball([0, 0.185, -0.012], [0.12, 0.105, 0.138]).ball([0, 0.183, 0.02], [0.132, 0.02, 0.168]).limb([0, 0.27, -0.09], [0, 0.275, 0.07], 0.016, 0.016);
    c.carve(() => { c.ball([0, 0.11, -0.01], [0.104, 0.102, 0.12]); });
  });
}

const gownBind = (x: number, y: number, z: number): Binding => {
  const free = ramp(0.98, 0.55, y);
  return z < 0 ? ['hips', 'skirt', free] : ['hips', x > 0 ? 'thighL' : 'thighR', free * 0.8];
};
/** Paziente: camice d'ospedale, capelli lunghi sul viso, tubicino ancora nel braccio. */
function patient(s: Sculptor): void {
  const body: Body = { build: THIN, limbs: 0.82, chest: 0.86, belly: 0.88 };
  nakedBody(s, body);
  top(s, body, { surface: T.gown, dye: 'none', sleeves: [0.75, 0.75], hem: 0.93, jag: 0.01, holes: 0.75, loose: 0.02, gore: chestBlood(THIN, 0, 0.26, 0.9) });
  s.layer(T.gown, { cell: 0.0215, torn: (x, y, z) => Math.max(tattered(0.56, 0.12, 0.72)(x, y, z), z > 0 ? 0.006 - Math.abs(x) : -1, 0.006 - Math.abs(z)), bind: gownBind, gore: bloody([0, 0.95, 0.12], 0.24, 0.8) }, (c) => { c.on('hips').flare([0, 0.09, 0], { top: 0.145, bottom: 0.225, height: 0.5, thick: 0.03, deep: 0.88, drape: 0.018 }); });
  barefoot(s, 0.95);
  deadHead(s, { size: 1.1, gaunt: 0.8 }, mouthBlood(THIN, 1.2));
  hair(s, 1.1, 0.55, 0.26);
  s.fix('foreR', (m) => { m.tube([[0, -0.04, 0.04], [0.05, -0.12, 0.1], [0.02, -0.28, 0.12], [0.06, -0.4, 0.08]], 0.006, T.tubing, 12); m.box([0.05, 0.03, 0.012], [0, -0.06, 0.038], T.gown); });
}

/** Motociclista trafitto: giubbotto di pelle, un ferro nel petto, fasce al braccio. */
function impaledBiker(s: Sculptor): void {
  const body: Body = { ...MAN, limbs: 1.04, chest: 1.08 };
  const blood = most(mouthBlood(HUMAN), chestBlood(HUMAN, 0.07, 0.2, 1));
  nakedBody(s, { ...body, gore: blood });
  top(s, body, { sleeves: [0.8, 0.8], hem: 0.9, loose: 0.01, gore: blood });
  top(s, body, { surface: T.jacket, dye: 'none', sleeves: [2, 0.95], hem: 0.93, jag: 0.04, holes: 0.75, loose: 0.027, open: 0.06, gore: blood });
  s.layer(T.jacket, { cell: 0.02, blend: 0.02, soft: 0.02 }, (c) => { c.on('chest').hoop([0, 0.29, -0.012], 0.088, 0.024, 0.95, { rx: 0.2 }); });
  impaled(s, [0.07, 0.13, 0.02], 0.78, 0.22);
  bandage(s, -1, HUMAN, 1.05);
  s.fix(limb('arm', 1), (m) => { for (let i = 0; i < 5; i++) m.cyl([0.001, 0.009, 0.03], [0.07 - Math.abs(i - 2) * 0.006, 0.02 - i * 0.012, 0.045 - i * 0.022], T.steel, { rz: -HALF, seg: 6 }); });
  trousers(s, body, { hems: [0.14, 0.13] });
  shoes(s, 0.2, 1.08);
  deadHead(s, { size: 1.13, gaunt: 0.4 }, mouthBlood(HUMAN));
  hair(s, 1.13, 0.6);
}

export const WALKERS: readonly FigureDef[] = [
  { build: HUMAN, sculpt: clerk }, { build: HUMAN, sculpt: flayed }, { build: HUMAN, sculpt: hooded },
  { build: HUMAN, sculpt: labourer }, { build: THIN, sculpt: patient }, { build: HUMAN, sculpt: impaledBiker },
];
