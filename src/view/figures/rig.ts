import * as THREE from 'three';
import type { Triple } from '../core/ModelBuilder';

/** The parent always comes before its children. `skirt` and `tail` carry flaps, scarves and hair. */
export const BONES = ['hips', 'spine', 'chest', 'head', 'jaw', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'skirt', 'tail'] as const;
export type Bone = (typeof BONES)[number];
export const PARENT: Readonly<Record<Bone, Bone | null>> = {
  hips: null, spine: 'hips', chest: 'spine', head: 'chest', jaw: 'head', armL: 'chest', foreL: 'armL', handL: 'foreL', armR: 'chest', foreR: 'armR', handR: 'foreR',
  thighL: 'hips', shinL: 'thighL', footL: 'shinL', thighR: 'hips', shinR: 'thighR', footR: 'shinR', skirt: 'hips', tail: 'chest',
};
export const boneIndex = Object.fromEntries(BONES.map((bone, i) => [bone, i])) as Record<Bone, number>;

/** Proportions of a body, in meters. */
export interface Build {
  readonly hipWidth: number; readonly thigh: number; readonly shin: number; readonly ankle: number;
  readonly waist: number; readonly trunk: number; readonly neck: number; readonly headForward: number;
  readonly shoulder: number; readonly shoulderUp: number; readonly upper: number; readonly fore: number;
  /** Half the thickness of the torso: how high the pelvis sits when lying on the ground. */
  readonly girth: number;
}
export const HUMAN: Build = { hipWidth: 0.1, thigh: 0.42, shin: 0.39, ankle: 0.09, waist: 0.1, trunk: 0.16, neck: 0.34, headForward: 0.02, shoulder: 0.19, shoulderUp: 0.24, upper: 0.28, fore: 0.25, girth: 0.13 };
const HIP_DROP = 0.02;
/** While being sculpted, arms and legs are slightly apart: this way armpits and groin do not fuse. */
const SPREAD = { arm: 0.7, leg: 0.08 };

export const hipHeight = (b: Build): number => b.thigh + b.shin + b.ankle + HIP_DROP;

export function jointsOf(b: Build): Record<Bone, Triple> {
  return {
    hips: [0, hipHeight(b), 0], spine: [0, b.waist, 0], chest: [0, b.trunk, 0], head: [0, b.neck, b.headForward], jaw: [0, 0.05, 0.01],
    armL: [b.shoulder, b.shoulderUp, 0], foreL: [0, -b.upper, 0], handL: [0, -b.fore, 0],
    armR: [-b.shoulder, b.shoulderUp, 0], foreR: [0, -b.upper, 0], handR: [0, -b.fore, 0],
    thighL: [b.hipWidth, -HIP_DROP, 0], shinL: [0, -b.thigh, 0], footL: [0, -b.shin, 0],
    thighR: [-b.hipWidth, -HIP_DROP, 0], shinR: [0, -b.thigh, 0], footR: [0, -b.shin, 0],
    skirt: [0, 0.02, -0.1], tail: [0, b.shoulderUp + 0.04, -0.09],
  };
}

const REST_TILT: Partial<Record<Bone, number>> = { armL: SPREAD.arm, armR: -SPREAD.arm, thighL: SPREAD.leg, thighR: -SPREAD.leg, footL: -SPREAD.leg, footR: SPREAD.leg };

/** Where each bone is during sculpting, relative to the feet. */
export function restPose(build: Build): THREE.Matrix4[] {
  const joints = jointsOf(build);
  const placed: THREE.Matrix4[] = [];
  BONES.forEach((bone) => {
    const local = new THREE.Matrix4().makeRotationZ(REST_TILT[bone] ?? 0).setPosition(...joints[bone]);
    const parent = PARENT[bone];
    placed.push(parent ? placed[boneIndex[parent]].clone().multiply(local) : local);
  });
  return placed;
}
