import * as THREE from 'three';
import { VIEW_TURN, WHEEL } from '../../config/controls';
import { clamp, type Point } from '../../domain/core/math';
import type { Stage } from './Stage';

const PITCH = 0.98;

/** Follows the player from above, leans out when aiming, shakes on hits. */
export class CameraRig {
  readonly focus = new THREE.Vector3();
  yaw = 0;
  private yawGoal = 0;
  private zoom = 19;
  private zoomGoal = 19;
  private trauma = 0;
  private readonly ray = new THREE.Raycaster();
  private readonly scratch = new THREE.Vector3();
  constructor(private readonly stage: Stage) {}

  shake(amount: number): void { this.trauma = Math.min(1, this.trauma + amount); }
  /** In and out by the same amount come back to where they started. */
  zoomBy(delta: number): void { this.zoomGoal = clamp(this.zoomGoal * Math.exp(delta * WHEEL.zoomPerPixel), 9, 27); }
  /** One step; after a free turn it goes back to the regular angles. */
  turn(side: number): void { this.yawGoal = (Math.round(this.yawGoal / VIEW_TURN.step) + side) * VIEW_TURN.step; }
  /** Free turn, without lag: the map stays under the mouse that drags it. */
  spin(angle: number): void { this.yaw += angle; this.yawGoal += angle; }
  jump(to: Point): void { this.focus.set(to.x, 0, to.y); }

  update(target: Point, lead: Point, dt: number, time: number): void {
    const follow = 1 - Math.exp(-dt * 9);
    this.focus.x += (target.x + lead.x - this.focus.x) * follow;
    this.focus.z += (target.y + lead.y - this.focus.z) * follow;
    this.zoom += (this.zoomGoal - this.zoom) * (1 - Math.exp(-dt * 8));
    this.yaw += (this.yawGoal - this.yaw) * (1 - Math.exp(-dt * 7));
    this.trauma = Math.max(0, this.trauma - dt * 1.7);
    const jolt = this.trauma ** 2 * 0.45;
    const { camera } = this.stage;
    const flat = Math.cos(PITCH) * this.zoom;
    camera.position.set(this.focus.x + Math.sin(this.yaw) * flat + Math.sin(time * 61) * jolt, Math.sin(PITCH) * this.zoom + Math.sin(time * 47) * jolt, this.focus.z + Math.cos(this.yaw) * flat);
    camera.lookAt(this.focus.x, 0.7, this.focus.z);
    camera.updateMatrixWorld();
  }

  /** From the screen (px) to the horizontal plane at height `height`. */
  toGround(sx: number, sy: number, height = 0): Point {
    const { width, height: h, camera } = this.stage;
    this.ray.setFromCamera(new THREE.Vector2((sx / width) * 2 - 1, 1 - (sy / h) * 2), camera);
    const { origin, direction } = this.ray.ray;
    const t = (height - origin.y) / Math.min(-1e-4, direction.y);
    return { x: origin.x + direction.x * t, y: origin.z + direction.z * t };
  }

  /** From the world to the screen (px). */
  toScreen(x: number, height: number, y: number): { x: number; y: number; depth: number } {
    const v = this.scratch.set(x, height, y);
    const depth = v.distanceTo(this.stage.camera.position);
    v.project(this.stage.camera);
    return { x: (v.x * 0.5 + 0.5) * this.stage.width, y: (0.5 - v.y * 0.5) * this.stage.height, depth };
  }

  /** What is behind the camera would be projected upside down, as if it were in front. */
  faces(x: number, y: number): boolean { return this.scratch.set(x, 0, y).applyMatrix4(this.stage.camera.matrixWorldInverse).z < -1; }

  /** Movement relative to the camera. */
  orient(mx: number, my: number): Point {
    const c = Math.cos(this.yaw);
    const s = Math.sin(this.yaw);
    return { x: mx * c + my * s, y: -mx * s + my * c };
  }
}
