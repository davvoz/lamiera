/** How a body moves. Angles are in radians, at full stride. */
export interface Gait {
  /** Opening of the legs and bend of the advancing knee. */
  readonly swing: number; readonly knee: number;
  /** How much the knees stay bent. */
  readonly crouch: number;
  /** Torso forward and back hunched. */
  readonly lean: number; readonly hunch: number;
  /** Sideways sway and twist of the shoulders. */
  readonly sway: number; readonly twist: number;
  /** Right leg dragged, from 0 to 1. */
  readonly limp: number;
  /** Speed at which the stride is full. */
  readonly full: number;
}

export const GAITS = {
  survivor: { swing: 0.62, knee: 1.05, crouch: 0.1, lean: 0.05, hunch: 0.06, sway: 0.04, twist: 0.2, limp: 0, full: 2.6 },
  dash: { swing: 0.82, knee: 1.5, crouch: 0.12, lean: 0.24, hunch: 0.1, sway: 0.03, twist: 0.3, limp: 0, full: 4 },
  shamble: { swing: 0.42, knee: 0.62, crouch: 0.1, lean: 0.14, hunch: 0.3, sway: 0.13, twist: 0.12, limp: 0.55, full: 1.2 },
  stalk: { swing: 0.5, knee: 0.8, crouch: 0.16, lean: 0.2, hunch: 0.42, sway: 0.07, twist: 0.2, limp: 0.15, full: 1.6 },
  sprint: { swing: 0.86, knee: 1.55, crouch: 0.2, lean: 0.42, hunch: 0.34, sway: 0.05, twist: 0.34, limp: 0, full: 2.6 },
  prowl: { swing: 0.6, knee: 1.1, crouch: 0.3, lean: 0.34, hunch: 0.34, sway: 0.05, twist: 0.16, limp: 0, full: 1.8 },
  stomp: { swing: 0.46, knee: 0.8, crouch: 0.2, lean: 0.14, hunch: 0.32, sway: 0.12, twist: 0.26, limp: 0, full: 0.9 },
  waddle: { swing: 0.36, knee: 0.55, crouch: 0.08, lean: -0.08, hunch: 0.16, sway: 0.2, twist: 0.16, limp: 0, full: 0.9 },
} as const satisfies Record<string, Gait>;

/** Radians of cycle per meter travelled: the foot on the ground must not slide. */
export const cadence = (gait: Gait, leg: number): number => Math.PI / (2 * leg * Math.sin(gait.swing));
