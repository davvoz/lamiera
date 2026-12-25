import { mix, ramp } from './sdf';
import type { Skeleton } from './Skeleton';

type Collapse = (s: Skeleton, t: number, side: number) => void;
const LYING = Math.PI / 2;
/** Un piccolo rimbalzo quando il corpo tocca terra. */
const bounce = (t: number, at: number): number => (t > at ? Math.exp(-(t - at) * 9) * Math.sin((t - at) * 22) * 0.05 : 0);

/** Sbalzato all'indietro. */
const backwards: Collapse = ({ bones, build, height }, t, side) => {
  const down = ramp(0, 0.52, t) ** 1.4;
  bones.hips.rotation.set(-down * (LYING - 0.04), side * down * 0.5, side * down * 0.35);
  bones.hips.position.y = mix(height, build.girth, down) + bounce(t, 0.5);
  bones.spine.rotation.x = mix(0.35, 0.02, down); bones.chest.rotation.set(mix(0.4, -0.05, down), 0, side * down * 0.2);
  bones.head.rotation.set(mix(0.5, -0.1, down), side * down * 0.8, side * down * 0.3);
  bones.armL.rotation.set(-0.9 * (1 - down) - 0.1, 0, mix(0.6, 1.25 + side * 0.5, down)); bones.armR.rotation.set(-1.1 * (1 - down) - 0.1, 0, -mix(0.6, 1 - side * 0.7, down));
  bones.foreL.rotation.x = -0.35; bones.foreR.rotation.x = -0.7 * down;
  bones.thighL.rotation.set(-0.55 * (1 - down) - 0.32 * down, 0, 0.16); bones.shinL.rotation.x = mix(0.3, 0.75, down);
  bones.thighR.rotation.set(-0.2 * (1 - down), 0, -0.26 * down); bones.shinR.rotation.x = 0.12;
  bones.footL.rotation.set(0.5 * down, 0.4, 0); bones.footR.rotation.set(0.6 * down, -0.6, 0);
};

/** Cede sulle ginocchia, poi cade di faccia. */
const forwards: Collapse = ({ bones, build, height }, t, side) => {
  const kneel = ramp(0, 0.4, t);
  const down = ramp(0.34, 0.86, t) ** 1.3;
  bones.hips.position.y = mix(mix(height, build.shin * 0.5 + build.thigh * 0.85, kneel), build.girth * 0.9, down) + bounce(t, 0.84);
  bones.hips.rotation.set(mix(0.1, LYING - 0.03, down), side * down * 0.4, side * down * 0.15);
  bones.spine.rotation.x = mix(0.35 * kneel, -0.05, down); bones.chest.rotation.set(mix(0.4 * kneel, -0.05, down), 0, 0);
  bones.head.rotation.set(mix(0.5 * kneel, -0.12, down), side * down * 1.1, 0);
  bones.armL.rotation.set(mix(-0.15, -2.3 + side * 0.6, down), 0, mix(0.15, 0.45, down)); bones.armR.rotation.set(mix(-0.1, 0.05, down), 0, -mix(0.15, 0.4, down));
  bones.foreL.rotation.x = -mix(0.2, 0.75, down); bones.foreR.rotation.x = -0.15;
  bones.thighL.rotation.set(mix(-0.35 * kneel, 0.05, down), 0, 0.12); bones.thighR.rotation.set(mix(-0.2 * kneel, -0.25, down), 0, -0.2 * down);
  bones.shinL.rotation.x = mix(1.6 * kneel, 0.06, down); bones.shinR.rotation.x = mix(1.5 * kneel, 0.5, down);
  bones.footL.rotation.set(1.1 * kneel, 0.3, 0); bones.footR.rotation.set(1.1 * kneel, -0.3, 0);
};

/** Gira su se stesso e si accascia su un fianco. */
const sideways: Collapse = ({ bones, build, height }, t, side) => {
  const down = ramp(0, 0.7, t) ** 1.3;
  const way = side < 0 ? -1 : 1;
  bones.hips.position.y = mix(height, build.hipWidth + 0.09, down) + bounce(t, 0.68);
  bones.hips.rotation.set(-0.25 * down, way * down * 1.1, way * down * (LYING - 0.12));
  bones.spine.rotation.set(0.25 * down, 0, 0); bones.chest.rotation.set(0.35 * down, way * 0.25 * down, 0);
  bones.head.rotation.set(0.3, 0, way * down * 0.35);
  bones.armL.rotation.set(-1.1 * down, 0, 0.25); bones.armR.rotation.set(-0.7 * down, 0, -0.25);
  bones.foreL.rotation.x = -1.1 * down; bones.foreR.rotation.x = -0.6 * down;
  bones.thighL.rotation.set(-0.95 * down, 0, 0.04); bones.thighR.rotation.set(-0.35 * down, 0, -0.04);
  bones.shinL.rotation.x = 1.25 * down; bones.shinR.rotation.x = 0.7 * down;
};

const STYLES = [backwards, forwards, sideways];

/** Mette in posa un corpo che cade da `seconds` secondi. */
export function fall(s: Skeleton, seconds: number, style: number, side: number): void {
  s.bones.skirt.rotation.set(0.05, 0, 0);
  s.bones.tail.rotation.set(0, 0, 0);
  s.bones.jaw.rotation.x = 0.45;
  STYLES[style % STYLES.length](s, seconds, side);
}
