import * as THREE from 'three';

export const BONES = ['hips', 'torso', 'head', 'armL', 'foreL', 'armR', 'foreR', 'thighL', 'shinL', 'thighR', 'shinR'] as const;
export type Bone = (typeof BONES)[number];
const HIP_HEIGHT = 0.78;

export interface Pose {
  x: number; z: number; facing: number; scale: number;
  stride: number; speed: number; time: number;
  /** Piega in avanti del busto. */
  lean: number;
  arms: 'swing' | 'reach' | 'melee' | 'aim';
  /** Avanzamento dell'attacco, 0..1; 1 = fermo. */
  action: number;
  crooked: number;
  mode?: 'sit' | 'lie' | 'dodge' | 'work';
  fall?: number;
}

/** Uno scheletro solo, rimesso in posa per ogni personaggio e poi copiato nelle istanze. */
export class Skeleton {
  readonly root = new THREE.Object3D();
  readonly bones = Object.fromEntries(BONES.map((name) => [name, new THREE.Object3D()])) as Record<Bone, THREE.Object3D>;
  readonly hand = new THREE.Object3D();

  constructor() {
    const { hips, torso, head, armL, foreL, armR, foreR, thighL, shinL, thighR, shinR } = this.bones;
    this.root.add(hips);
    hips.add(torso, thighL, thighR);
    torso.add(head, armL, armR);
    armL.add(foreL); armR.add(foreR); thighL.add(shinL); thighR.add(shinR);
    foreR.add(this.hand);
    torso.position.y = 0.06;
    head.position.y = 0.46;
    armL.position.set(0.235, 0.38, 0); armR.position.set(-0.235, 0.38, 0);
    foreL.position.y = -0.25; foreR.position.y = -0.25;
    this.hand.position.y = -0.28;
    thighL.position.set(0.095, -0.03, 0); thighR.position.set(-0.095, -0.03, 0);
    shinL.position.y = -0.34; shinR.position.y = -0.34;
  }

  pose(p: Pose): void {
    const b = this.bones;
    const walk = p.stride * 3.6;
    const amount = Math.min(1, p.speed / 2.4);
    const sway = Math.sin(walk);
    this.root.position.set(p.x, 0, p.z);
    this.root.rotation.set(0, Math.PI / 2 - p.facing, 0);
    this.root.scale.setScalar(p.scale);
    b.hips.position.set(0, HIP_HEIGHT + Math.abs(Math.cos(walk)) * 0.045 * amount - 0.025 * amount, 0);
    b.hips.rotation.set(0, sway * 0.12 * amount, p.crooked * 0.1);
    b.thighL.rotation.set(-sway * 0.72 * amount, 0, 0.03);
    b.thighR.rotation.set(sway * 0.72 * amount, 0, -0.03);
    b.shinL.rotation.x = Math.max(0, Math.cos(walk)) * 1.0 * amount + 0.04;
    b.shinR.rotation.x = Math.max(0, -Math.cos(walk)) * 1.0 * amount + 0.04;
    const breath = Math.sin(p.time * 2.1) * 0.018;
    b.torso.rotation.set(p.lean + breath + amount * 0.07, -sway * 0.14 * amount, -p.crooked * 0.14);
    b.head.rotation.set(-p.lean * 0.6, 0, p.crooked * 0.38);
    this.poseArms(p, sway * amount);
    if (p.mode) this.special(p);
    if (p.fall !== undefined) this.collapse(p.fall, p.crooked);
    this.root.updateMatrixWorld(true);
  }

  private poseArms(p: Pose, sway: number): void {
    const { armL, foreL, armR, foreR, torso } = this.bones;
    const breath = Math.sin(p.time * 2.1) * 0.03;
    armL.rotation.set(sway * 0.6, 0, 0.13 + breath);
    armR.rotation.set(-sway * 0.6, 0, -0.13 - breath);
    foreL.rotation.set(-0.35, 0, 0);
    foreR.rotation.set(-0.35, 0, 0);
    if (p.arms === 'aim') {
      const kick = (1 - p.action) * 0.3;
      armR.rotation.set(-1.25 - kick, 0.12, -0.05); foreR.rotation.set(-0.35 + kick, 0, 0);
      armL.rotation.set(-1.32 - kick * 0.5, -0.62, 0); foreL.rotation.set(-0.35, 0, 0);
      torso.rotation.x -= kick * 0.25;
      return;
    }
    if (p.arms === 'melee') {
      if (p.action >= 1) { armR.rotation.x -= 0.35; foreR.rotation.x = -1.05; return; }
      // Caricamento, colpo secco, ritorno.
      const wind = Math.min(1, p.action / 0.3);
      const hit = Math.max(0, Math.min(1, (p.action - 0.3) / 0.16));
      const back = Math.max(0, (p.action - 0.5) / 0.5);
      const lift = wind * (1 - hit);
      armR.rotation.set((-2.65 * lift - 0.75 * hit) * (1 - back) - 0.35 * back, 0, -0.25 * lift + 0.4 * hit * (1 - back));
      foreR.rotation.x = -0.9 * lift - 0.15 * hit - 0.7 * back;
      torso.rotation.y += -0.55 * lift + 0.6 * hit * (1 - back);
      torso.rotation.x += 0.28 * hit * (1 - back) - 0.12 * lift;
      return;
    }
    if (p.arms === 'reach') this.reach(p);
  }

  /** Braccia tese, molli e diverse; durante l'attacco si alzano e si abbattono. */
  private reach(p: Pose): void {
    const { armL, foreL, armR, foreR, torso } = this.bones;
    const drift = Math.sin(p.time * 1.7 + p.crooked * 9) * 0.13;
    const strike = p.action < 1 ? Math.sin(Math.min(1, p.action / 0.45) * Math.PI) : 0;
    const slam = p.action < 1 && p.action > 0.38 ? Math.sin(((p.action - 0.38) / 0.62) * Math.PI) : 0;
    armL.rotation.set(-1.05 + drift - strike * 1.1 + slam * 0.5 + p.crooked * 0.35, 0, 0.1);
    armR.rotation.set(-0.85 - drift - strike * 1.2 + slam * 0.5 - p.crooked * 0.45, 0, -0.1);
    foreL.rotation.x = -0.4 - drift;
    foreR.rotation.x = -0.55 + drift;
    torso.rotation.x += slam * 0.45 - strike * 0.15;
  }

  private special(p: Pose): void {
    const { hips, torso, thighL, thighR, shinL, shinR, armL, armR, foreL, foreR } = this.bones;
    if (p.mode === 'dodge') { torso.rotation.x = 0.75; hips.position.y = 0.6; thighL.rotation.x = -1.1; thighR.rotation.x = 0.5; return; }
    if (p.mode === 'work') {
      const beat = Math.sin(p.time * 11);
      armL.rotation.set(-1.0 + beat * 0.16, -0.2, 0); armR.rotation.set(-1.0 - beat * 0.16, 0.2, 0);
      foreL.rotation.x = -0.7; foreR.rotation.x = -0.7;
      torso.rotation.x = 0.35;
      return;
    }
    if (p.mode === 'sit') {
      hips.position.y = 0.52;
      for (const thigh of [thighL, thighR]) thigh.rotation.x = -1.5;
      for (const shin of [shinL, shinR]) shin.rotation.x = 1.35;
      armL.rotation.set(-0.7 + Math.sin(p.time * 5) * 0.1, 0, 0.1); foreL.rotation.x = -1.1;
      armR.rotation.set(-0.8, 0, -0.1); foreR.rotation.x = -1.2 + Math.sin(p.time * 9) * 0.18;
      return;
    }
    this.root.position.y = 0.55;
    hips.position.y = 0;
    hips.rotation.x = -Math.PI / 2;
    armL.rotation.set(0, 0, 0.1); armR.rotation.set(-0.4, 0, -0.1);
  }

  private collapse(t: number, side: number): void {
    const { hips, armL, armR, thighL, thighR, shinL, head } = this.bones;
    const fall = Math.min(1, t * t * 3.2);
    hips.rotation.x = -fall * (Math.PI / 2 - 0.08);
    hips.rotation.z = side * fall * 0.6;
    hips.position.y = HIP_HEIGHT * (1 - fall) + 0.13 * fall;
    armL.rotation.set(-0.3, 0, 0.4 + fall * 0.8); armR.rotation.set(-0.2, 0, -0.4 - fall * 0.9);
    thighL.rotation.x = -fall * 0.5; shinL.rotation.x = fall * 0.9; thighR.rotation.set(0, 0, -fall * 0.25);
    head.rotation.z = side * fall;
  }
}
