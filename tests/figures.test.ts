import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { ZOMBIES } from '../src/config/zombies';
import { ALL_FIGURES, type FigureOrder, FIGURES, sculptFigure } from '../src/view/figures/catalogue';
import { type Bone, boneIndex, BONES, restPose } from '../src/view/figures/rig';
import { SIZES, type Skin, type SkinAttribute } from '../src/view/figures/Sculptor';

/** Distance between two sections of the forearm, in meters. */
const SECTION = 0.005;
/** Sections of the forearm, from just below the elbow to just past the wrist, that no triangle crosses: there the hand would float in the air. */
function bareSections({ attributes: { position }, index }: Skin, { kind, variant }: FigureOrder, side: 'L' | 'R'): number {
  const rest = restPose(FIGURES[kind][variant].build);
  const joint = (bone: Bone): Vector3 => new Vector3().setFromMatrixPosition(rest[boneIndex[bone]]);
  const elbow = joint(`fore${side}`);
  const axis = joint(`hand${side}`).sub(elbow);
  const length = axis.length() + 0.03;
  axis.normalize();
  const covered = Array.from({ length: Math.floor(length / SECTION) }, () => false);
  const point = new Vector3();
  for (let t = 0; t < index.length; t += 3) {
    const corners = [0, 1, 2].map((k) => {
      const at = point.fromArray(position, index[t + k] * 3).sub(elbow).dot(axis);
      return { at, far: point.addScaledVector(axis, -at).length() };
    });
    if (corners.some(({ far }) => far > 0.12)) continue;
    const [low, high] = [Math.min(...corners.map(({ at }) => at)), Math.max(...corners.map(({ at }) => at))];
    covered.fill(true, Math.max(0, Math.ceil(low / SECTION)), Math.max(0, Math.floor(high / SECTION) + 1));
  }
  // The elbow belongs to the upper arm.
  return covered.slice(Math.round(0.02 / SECTION)).filter((skin) => !skin).length;
}

describe('personaggi scolpiti', () => {
  it('ogni zombie della configurazione ha un corpo', () => {
    expect(Object.keys(ZOMBIES).filter((kind) => !FIGURES[kind])).toEqual([]);
  });
  it.each(ALL_FIGURES.map((order) => [`${order.kind} ${order.variant}`, order] as const))('%s è una pelle valida, legata a ossa vere e non troppo pesante', (_name, order) => {
    const { body, shadow } = sculptFigure(order);
    const { attributes, index } = body;
    const vertices = attributes.position.length / 3;
    (Object.keys(SIZES) as SkinAttribute[]).forEach((name) => expect(attributes[name].length, name).toBe(vertices * SIZES[name]));
    expect(attributes.position.every(Number.isFinite) && attributes.normal.every(Number.isFinite)).toBe(true);
    expect(index.every((v) => v < vertices)).toBe(true);
    expect(attributes.aBind.every((v, i) => v >= 0 && v < (i % 4 === 2 ? 1.001 : BONES.length))).toBe(true);
    expect(index.length / 3).toBeLessThan(order.kind === 'hero' ? 60000 : 20000);
    expect(shadow.index.length).toBeLessThan(index.length * 0.75);
    const feet = attributes.position.reduce((low, v, i) => (i % 3 === 1 ? Math.min(low, v) : low), 9);
    expect(Math.abs(feet)).toBeLessThan(0.06);
    expect([bareSections(body, order, 'L'), bareSections(body, order, 'R')], 'mani attaccate alle braccia').toEqual([0, 0]);
  }, 20000);
});
