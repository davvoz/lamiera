import * as THREE from 'three';
import { mix, ramp } from './sdf';
import type { Pose, Skeleton } from './Skeleton';

const DOWN = new THREE.Vector3(0, -1, 0);
const scratch = { target: new THREE.Vector3(), elbow: new THREE.Vector3(), axis: new THREE.Vector3(), pole: new THREE.Vector3(), chest: new THREE.Matrix4(), turn: new THREE.Quaternion() };

/** Brings a hand to a point (in the root's frame) by bending the elbow down and outwards. */
export function reachFor(s: Skeleton, side: 1 | -1, x: number, y: number, z: number): void {
  const { bones, build, root } = s;
  const [arm, fore] = side === 1 ? [bones.armL, bones.foreL] : [bones.armR, bones.foreR];
  const { target, elbow, axis, pole, chest, turn } = scratch;
  chest.copy(root.matrixWorld).invert().multiply(bones.chest.matrixWorld).invert();
  target.set(x, y, z).applyMatrix4(chest).sub(arm.position);
  // The hand ends a little beyond the wrist: the grip is at the middle of the fist.
  const [upper, lower] = [build.upper, build.fore + 0.06];
  const distance = Math.min(target.length(), (upper + lower) * 0.995);
  axis.copy(target).normalize();
  const along = (upper * upper - lower * lower + distance * distance) / (2 * distance);
  pole.set(side * 0.75, -1, -0.25).addScaledVector(axis, -axis.dot(pole)).normalize();
  elbow.copy(axis).multiplyScalar(along).addScaledVector(pole, Math.sqrt(Math.max(0, upper * upper - along * along)));
  arm.quaternion.setFromUnitVectors(DOWN, target.copy(elbow).normalize());
  target.copy(axis).multiplyScalar(distance).sub(elbow).normalize().applyQuaternion(turn.copy(arm.quaternion).invert());
  fore.quaternion.setFromUnitVectors(DOWN, target);
}

function swingArms({ bones }: Skeleton, p: Pose, amount: number): void {
  const step = Math.sin(p.phase) * amount;
  const breath = Math.sin(p.time * 2.1) * 0.02;
  const bent = 0.3 + amount * 0.75 + Math.max(0, p.gait.swing - 0.6);
  bones.armL.rotation.set(step * 0.75, 0, 0.17 + breath);
  bones.armR.rotation.set(-step * 0.75, 0, -0.17 - breath);
  bones.foreL.rotation.x = -bent + step * 0.3;
  bones.foreR.rotation.x = -bent - step * 0.3;
}

/** The ranged weapon rests against the right shoulder; the hands reach for it, not the other way round. */
function aim(s: Skeleton, p: Pose, amount: number): void {
  const { bones, root, weapon } = s;
  const ready = p.ready ?? 1;
  const kick = (1 - p.action) ** 2 * ready;
  bones.spine.rotation.y -= mix(0.25, 0.42, ready);
  bones.chest.rotation.y -= mix(0.2, 0.34, ready);
  bones.chest.rotation.x += 0.08 * ready - kick * 0.1;
  bones.head.rotation.y += mix(0.4, 0.62, ready);
  bones.head.rotation.x += 0.1 * ready;
  root.updateMatrixWorld(true);
  const top = scratch.target.setFromMatrixPosition(scratch.chest.copy(root.matrixWorld).invert().multiply(bones.chest.matrixWorld));
  const bob = Math.sin(p.phase * 2) * 0.015 * amount;
  const [x, y, z] = [top.x - mix(0.1, 0.09, ready), top.y + mix(0.03, 0.21, ready) + bob, top.z + mix(0.27, 0.36, ready) - kick * 0.09];
  const pitch = mix(0.55, 0.02, ready) - kick * 0.12;
  const yaw = mix(0.5, 0, ready);
  weapon.position.set(x, y, z);
  weapon.rotation.set(pitch, yaw, 0, 'YXZ');
  const front = 0.24;
  reachFor(s, -1, x, y - 0.07, z - 0.01);
  reachFor(s, 1, x + Math.sin(yaw) * Math.cos(pitch) * front, y - 0.03 - Math.sin(pitch) * front, z + Math.cos(yaw) * Math.cos(pitch) * front);
}

/** Wind-up, sharp strike, return. Even strikes come down from above, odd ones sweep sideways. */
function strike({ bones }: Skeleton, p: Pose): void {
  const wind = ramp(0, 0.26, p.action);
  const hit = ramp(0.27, 0.42, p.action);
  const back = ramp(0.52, 1, p.action);
  const lift = wind * (1 - hit);
  const blow = hit * (1 - back);
  const side = (p.blow ?? 0) % 2;
  bones.armR.rotation.set(mix(mix(-0.35, -2.75, lift), -0.95, blow) + side * lift * 1.35, side * (-0.9 * lift + 0.9 * blow), mix(-0.17, -0.45, lift) + blow * 0.35 - side * lift * 0.75);
  bones.foreR.rotation.x = mix(mix(-1.05, -1.35, lift), -0.12, blow);
  bones.handR.rotation.x = -0.5 * lift + 0.55 * blow;
  bones.armL.rotation.set(-0.5 * lift + 0.45 * blow, 0, 0.3 + lift * 0.35);
  bones.foreL.rotation.x = -1.1;
  bones.hips.rotation.y += -0.18 * lift + 0.2 * blow;
  bones.spine.rotation.y += -0.32 * lift + (0.34 + side * 0.15) * blow;
  bones.chest.rotation.y += -0.36 * lift + (0.38 + side * 0.2) * blow;
  bones.spine.rotation.x += -0.12 * lift + 0.24 * blow;
  bones.chest.rotation.x += -0.12 * lift + 0.16 * blow;
  bones.head.rotation.y += 0.6 * lift - 0.6 * blow;
}

const HOLD = new THREE.Matrix4().makeRotationX(1.35).setPosition(0, -0.07, 0);
/** The handle passes through the right fist. */
function holdInFist({ bones, root, weapon }: Skeleton): void {
  root.updateMatrixWorld(true);
  scratch.chest.copy(root.matrixWorld).invert().multiply(bones.handR.matrixWorld).multiply(HOLD);
  scratch.chest.decompose(weapon.position, weapon.quaternion, scratch.axis);
}

/** Arms of the dead: outstretched, only one outstretched or dangling depending on the individual; runners let them fly behind. */
function grope({ bones }: Skeleton, p: Pose, amount: number): void {
  const { armL, armR, foreL, foreR, handL, handR, spine, chest, head, jaw } = bones;
  const drift = Math.sin(p.time * 1.7 + p.crooked * 9) * 0.13;
  const step = Math.sin(p.phase) * amount;
  const habit = Math.floor(Math.abs(p.crooked) * 40) % 3;
  const running = p.gait.swing > 0.7 ? amount : 0;
  const [wantL, wantR] = [habit === 2 ? 0.25 : 1, habit === 1 ? 0.2 : 0.85].map((want) => want * (1 - running * 0.75));
  const raise = p.action < 1 ? Math.sin(Math.min(1, p.action / 0.45) * Math.PI) : 0;
  const slam = p.action < 1 ? Math.sin(ramp(0.36, 1, p.action) * Math.PI) : 0;
  const strikeL = raise * 1.2 - slam * 0.35;
  armL.rotation.set(-1.15 * wantL + drift - strikeL + running * (0.35 + step * 0.9) + step * 0.2, -0.12 * wantL, 0.16 + running * 0.35 + raise * 0.2);
  armR.rotation.set(-1.15 * wantR - drift - strikeL * 1.1 + running * (0.35 - step * 0.9) - step * 0.2, 0.12 * wantR, -0.16 - running * 0.35 - raise * 0.2);
  foreL.rotation.set(-0.45 * wantL - drift - running * 0.9 - raise * 0.5, 0, 0);
  foreR.rotation.set(-0.55 * wantR + drift - running * 0.9 - raise * 0.5, 0, 0);
  handL.rotation.x = 0.35 * wantL + drift * 2 - raise * 0.8;
  handR.rotation.x = 0.45 * wantR - drift * 2 - raise * 0.8;
  spine.rotation.x += slam * 0.3 - raise * 0.16;
  chest.rotation.x += slam * 0.3 - raise * 0.18;
  head.rotation.x -= slam * 0.3;
  jaw.rotation.x += raise * 0.4 + slam * 0.25;
}

export function poseArms(s: Skeleton, p: Pose, amount: number): void {
  if (p.arms === 'reach') { grope(s, p, amount); return; }
  swingArms(s, p, amount);
  if (p.arms === 'aim') { aim(s, p, amount); return; }
  if (p.action < 1) strike(s, p);
  else { s.bones.armR.rotation.x -= 0.2; s.bones.foreR.rotation.x -= 0.45; }
  holdInFist(s);
}
