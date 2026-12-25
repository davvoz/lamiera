import type { Pose, Skeleton } from './Skeleton';

type Task = (s: Skeleton, p: Pose) => void;
const TASKS: Readonly<Record<NonNullable<Pose['mode']>, Task>> = {
  /** Tuffo in avanti, raccolto. */
  dodge: ({ bones }) => {
    bones.hips.position.y *= 0.76;
    bones.spine.rotation.x = 0.5;
    bones.chest.rotation.x = 0.45;
    bones.head.rotation.x = -0.6;
    bones.thighL.rotation.x = -1.35; bones.shinL.rotation.x = 1.5;
    bones.thighR.rotation.x = 0.45; bones.shinR.rotation.x = 0.7;
    bones.armL.rotation.set(-0.9, 0, 0.5); bones.armR.rotation.set(0.7, 0, -0.5);
    bones.skirt.rotation.x = 0.9;
  },
  work: ({ bones }, { time }) => {
    const beat = Math.sin(time * 11);
    bones.armL.rotation.set(-0.85 + beat * 0.12, -0.25, 0.1); bones.armR.rotation.set(-0.95 - beat * 0.22, 0.25, -0.1);
    bones.foreL.rotation.x = -0.75; bones.foreR.rotation.x = -0.8 - beat * 0.2;
    bones.spine.rotation.x = 0.2; bones.chest.rotation.x = 0.22;
    bones.head.rotation.set(0.12, Math.sin(time * 0.8) * 0.12, 0);
  },
  sit: ({ bones }, { time }) => {
    bones.hips.position.y = 0.56;
    bones.spine.rotation.x = -0.06;
    for (const side of ['L', 'R'] as const) {
      const out = side === 'L' ? 1 : -1;
      bones[`thigh${side}`].rotation.set(-1.45, out * 0.14, 0);
      bones[`shin${side}`].rotation.x = 1.35;
      bones[`foot${side}`].rotation.x = 0.08;
    }
    bones.skirt.rotation.x = 1.3;
    bones.armL.rotation.set(-0.65 + Math.sin(time * 5) * 0.08, 0, 0.12); bones.foreL.rotation.x = -1.1;
    bones.armR.rotation.set(-0.7, 0, -0.12); bones.foreR.rotation.x = -1.15 + Math.sin(time * 9) * 0.15;
  },
  lie: ({ bones, root }) => {
    root.position.y = 0.57;
    bones.hips.position.y = 0;
    bones.hips.rotation.set(-Math.PI / 2, 0, 0);
    for (const bone of ['spine', 'chest', 'head', 'thighL', 'thighR', 'shinR', 'skirt', 'tail'] as const) bones[bone].rotation.set(0, 0, 0);
    bones.shinL.rotation.x = 0.25;
    bones.armL.rotation.set(0, 0, 0.16); bones.foreL.rotation.x = -0.2;
    bones.armR.rotation.set(-0.35, 0.3, -0.1); bones.foreR.rotation.x = -1.3;
  },
};

/** Le posture che sostituiscono il cammino. */
export const poseTask: Task = (s, p) => { if (p.mode) TASKS[p.mode](s, p); };
