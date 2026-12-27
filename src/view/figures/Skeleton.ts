import * as THREE from 'three';
import { poseArms } from './arms';
import { fall } from './falls';
import type { Gait } from './gaits';
import { type Bone, BONES, type Build, hipHeight, HUMAN, jointsOf, PARENT } from './rig';
import { poseTask } from './tasks';

export type Bones = Record<Bone, THREE.Object3D>;

export interface Pose {
  x: number; z: number; /** Height of the ground underfoot. */ y?: number; facing: number; scale: number;
  /** Step phase in radians and speed in meters per second. */
  phase: number; speed: number; time: number;
  gait: Gait;
  arms: 'melee' | 'aim' | 'reach';
  /** Progress of the attack, 0..1; 1 = still. */
  action: number;
  /** Asymmetry of the individual, between -1 and 1. */
  crooked: number;
  /** Number of the current strike: the swings alternate. */
  blow?: number;
  /** Ranged weapon lowered (0) or aimed (1). */
  ready?: number;
  /** Hit just taken, from 1 to 0. */
  flinch?: number;
  mode?: 'sit' | 'lie' | 'dodge' | 'work';
  /** Seconds since death and way of falling. */
  fall?: number; fallStyle?: number;
}

/** A single skeleton: it takes the measures of a body, strikes a pose and is copied into the table of its group. */
export class Skeleton {
  readonly root = new THREE.Object3D();
  readonly bones = Object.fromEntries(BONES.map((name) => [name, new THREE.Object3D()])) as Bones;
  /** Where the held item sits. */
  readonly weapon = new THREE.Object3D();
  build: Build = HUMAN;

  constructor() {
    this.root.rotation.order = 'YXZ';
    BONES.forEach((name) => {
      const parent = PARENT[name];
      (parent ? this.bones[parent] : this.root).add(this.bones[name]);
      this.bones[name].rotation.order = 'YXZ';
    });
    this.root.add(this.weapon);
    this.wear(HUMAN);
  }

  wear(build: Build): this {
    this.build = build;
    const joints = jointsOf(build);
    BONES.forEach((name) => this.bones[name].position.set(...joints[name]));
    return this;
  }

  pose(p: Pose): void {
    const { root, bones } = this;
    root.position.set(p.x, p.y ?? 0, p.z);
    root.rotation.set(0, Math.PI / 2 - p.facing, 0);
    root.scale.setScalar(p.scale);
    BONES.forEach((name) => bones[name].rotation.set(0, 0, 0));
    const amount = Math.min(1, p.speed / p.gait.full);
    this.stand(p, amount);
    this.walk(p, amount);
    poseArms(this, p, amount);
    if (p.mode) poseTask(this, p);
    if (p.fall !== undefined) fall(this, p.fall, p.fallStyle ?? 0, p.crooked);
    root.updateMatrixWorld(true);
  }

  /** Torso and head: breathing, weight shifting when still, twist opposite to the legs when walking. */
  private stand({ gait, time, crooked, phase, flinch = 0 }: Pose, amount: number): void {
    const { hips, spine, chest, head, jaw, tail } = this.bones;
    const step = Math.sin(phase);
    const still = 1 - amount;
    const breath = Math.sin(time * 2.1);
    const shift = Math.sin(time * 0.7) * still;
    hips.position.x = shift * 0.012 + Math.cos(phase) * gait.sway * 0.18 * amount;
    hips.rotation.set(0, step * gait.twist * 0.6 * amount, shift * 0.02 + Math.cos(phase) * gait.sway * 0.45 * amount + crooked * 0.05);
    spine.rotation.set(gait.lean * (0.45 + 0.55 * amount) + gait.hunch * 0.35 - flinch * 0.35, -step * gait.twist * 0.7 * amount, -hips.rotation.z * 0.7 - crooked * 0.07);
    chest.rotation.set(gait.hunch * 0.65 + breath * 0.016 - flinch * 0.25, -step * gait.twist * 0.9 * amount + flinch * crooked * 0.5, -hips.rotation.z * 0.6 - crooked * 0.08);
    // The head keeps facing forward whatever the torso does.
    const bend = spine.rotation.x + chest.rotation.x;
    const twist = hips.rotation.y + spine.rotation.y + chest.rotation.y;
    head.rotation.set(-bend * 0.8 + Math.abs(step) * 0.03 * amount + flinch * 0.5, -twist * 0.85 + Math.sin(time * 0.43) * 0.16 * still, crooked * 0.3 + Math.sin(time * 0.9) * gait.sway * 0.4);
    jaw.rotation.x = 0.1 + (Math.sin(time * 1.3) + 1) * 0.06 + flinch * 0.3;
    tail.rotation.set(0.12 + amount * 0.5 + Math.sin(time * 6.1 + phase) * 0.1 * amount - bend * 0.4, 0, Math.sin(phase) * 0.12 * amount + Math.sin(time * 1.7) * 0.05);
  }

  /** Legs with heel-to-toe contact; the pelvis sits at the height that lets the straighter leg touch the ground. */
  private walk({ gait, phase, crooked }: Pose, amount: number): void {
    const { hips, skirt, thighL, thighR } = this.bones;
    const left = this.leg(1, gait, phase, amount, 1);
    const right = this.leg(-1, gait, phase, amount, 1 - gait.limp * Math.min(1, 0.45 + Math.abs(crooked)));
    hips.position.y = Math.max(left, right) + this.build.ankle + 0.02 + Math.max(0, gait.swing - 0.6) * Math.abs(Math.cos(phase)) * 0.22 * amount;
    skirt.rotation.x = Math.max(0.03, thighL.rotation.x, thighR.rotation.x) * 0.85 + amount * 0.14 + Math.sin(phase * 2) * 0.05 * amount;
  }

  private leg(side: 1 | -1, gait: Gait, phase: number, amount: number, strength: number): number {
    const { thighL, thighR, shinL, shinR, footL, footR } = this.bones;
    const [thigh, shin, foot] = side === 1 ? [thighL, shinL, footL] : [thighR, shinR, footR];
    const ahead = Math.sin(phase) * side;
    const lifted = Math.max(0, Math.cos(phase) * side);
    const knee = gait.knee * lifted * amount * strength + gait.crouch * 2;
    const hip = -(ahead * gait.swing * strength + lifted * gait.knee * 0.24) * amount - gait.crouch;
    const drag = (1 - strength) * 0.5 * amount;
    thigh.rotation.set(hip, side * (0.08 + drag), side * 0.045);
    shin.rotation.x = knee;
    foot.rotation.x = -(hip + knee) + (0.13 - 0.42 * ahead) * amount * Math.min(1, gait.swing * 1.6) + drag;
    return this.build.thigh * Math.cos(hip) + this.build.shin * Math.cos(hip + knee);
  }

  /** Pelvis height of someone standing. */
  get height(): number { return hipHeight(this.build); }
}
