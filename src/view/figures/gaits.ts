/** Come si muove un corpo. Gli angoli sono in radianti, a passo pieno. */
export interface Gait {
  /** Apertura delle gambe e piega del ginocchio che avanza. */
  readonly swing: number; readonly knee: number;
  /** Quanto resta piegato sulle ginocchia. */
  readonly crouch: number;
  /** Busto in avanti e schiena curva. */
  readonly lean: number; readonly hunch: number;
  /** Dondolio laterale e torsione delle spalle. */
  readonly sway: number; readonly twist: number;
  /** Gamba destra trascinata, da 0 a 1. */
  readonly limp: number;
  /** Velocità a cui il passo è pieno. */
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

/** Radianti di ciclo per metro percorso: il piede a terra non deve scivolare. */
export const cadence = (gait: Gait, leg: number): number => Math.PI / (2 * leg * Math.sin(gait.swing));
