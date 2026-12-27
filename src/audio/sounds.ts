/** Synthesized effects: every sound is a stack of layers described here. */
export interface Tone { wave: OscillatorType | 'noise'; from: number; to?: number; length: number; gain: number; delay?: number; attack?: number; filter?: BiquadFilterType; cutoff?: number; q?: number }

export const SOUNDS: Readonly<Record<string, readonly Tone[]>> = {
  wood: [{ wave: 'noise', from: 0, length: 0.09, gain: 0.5, filter: 'bandpass', cutoff: 900, q: 1.5 }, { wave: 'triangle', from: 210, to: 90, length: 0.11, gain: 0.5 }],
  stone: [{ wave: 'noise', from: 0, length: 0.11, gain: 0.55, filter: 'bandpass', cutoff: 2100, q: 1 }, { wave: 'square', from: 160, to: 60, length: 0.07, gain: 0.14 }],
  metal: [{ wave: 'square', from: 640, to: 590, length: 0.2, gain: 0.07 }, { wave: 'triangle', from: 1480, to: 1390, length: 0.32, gain: 0.13 }, { wave: 'noise', from: 0, length: 0.06, gain: 0.4, filter: 'highpass', cutoff: 2600 }],
  flesh: [{ wave: 'noise', from: 0, length: 0.12, gain: 0.65, filter: 'lowpass', cutoff: 700 }, { wave: 'sine', from: 130, to: 45, length: 0.14, gain: 0.65 }],
  ground: [{ wave: 'noise', from: 0, length: 0.14, gain: 0.5, attack: 0.02, filter: 'bandpass', cutoff: 1200, q: 0.8 }, { wave: 'triangle', from: 120, to: 55, length: 0.09, gain: 0.35 }],
  whoosh: [{ wave: 'noise', from: 0, length: 0.9, gain: 0.8, attack: 0.12, filter: 'lowpass', cutoff: 1100 }, { wave: 'sine', from: 70, to: 38, length: 0.6, gain: 0.5 }],
  splash: [{ wave: 'noise', from: 0, length: 0.5, gain: 0.4, attack: 0.06, filter: 'bandpass', cutoff: 1500, q: 0.7 }, { wave: 'sine', from: 420, to: 180, length: 0.22, gain: 0.14, delay: 0.1 }],
  swing: [{ wave: 'noise', from: 0, length: 0.16, gain: 0.2, attack: 0.05, filter: 'bandpass', cutoff: 1300, q: 1.2 }],
  step: [{ wave: 'noise', from: 0, length: 0.06, gain: 0.1, filter: 'lowpass', cutoff: 620 }],
  dodge: [{ wave: 'noise', from: 0, length: 0.22, gain: 0.24, attack: 0.04, filter: 'bandpass', cutoff: 700 }],
  crossbow: [{ wave: 'triangle', from: 320, to: 70, length: 0.13, gain: 0.5 }, { wave: 'noise', from: 0, length: 0.07, gain: 0.35, filter: 'highpass', cutoff: 1900 }],
  nailer: [{ wave: 'noise', from: 0, length: 0.06, gain: 0.45, filter: 'bandpass', cutoff: 1900 }, { wave: 'square', from: 190, to: 70, length: 0.05, gain: 0.2 }],
  scattergun: [{ wave: 'noise', from: 0, length: 0.42, gain: 1, filter: 'lowpass', cutoff: 2300 }, { wave: 'sine', from: 150, to: 32, length: 0.32, gain: 0.95 }],
  coilgun: [{ wave: 'sawtooth', from: 1900, to: 110, length: 0.22, gain: 0.24 }, { wave: 'sine', from: 95, to: 38, length: 0.26, gain: 0.6 }],
  explosion: [{ wave: 'noise', from: 0, length: 1.3, gain: 1.1, filter: 'lowpass', cutoff: 760 }, { wave: 'sine', from: 95, to: 22, length: 0.9, gain: 1.1 }],
  gain: [{ wave: 'triangle', from: 520, to: 700, length: 0.08, gain: 0.13 }],
  craft: [{ wave: 'triangle', from: 1200, to: 1130, length: 0.12, gain: 0.14 }, { wave: 'triangle', from: 1500, to: 1420, length: 0.16, gain: 0.14, delay: 0.11 }],
  done: [{ wave: 'triangle', from: 523, length: 0.15, gain: 0.2 }, { wave: 'triangle', from: 659, length: 0.15, gain: 0.2, delay: 0.09 }, { wave: 'triangle', from: 784, length: 0.35, gain: 0.2, delay: 0.18 }],
  place: [{ wave: 'noise', from: 0, length: 0.12, gain: 0.5, filter: 'lowpass', cutoff: 1100 }, { wave: 'triangle', from: 170, to: 70, length: 0.13, gain: 0.6 }],
  break: [{ wave: 'noise', from: 0, length: 0.5, gain: 0.7, filter: 'bandpass', cutoff: 800, q: 0.6 }, { wave: 'triangle', from: 200, to: 40, length: 0.35, gain: 0.5 }],
  click: [{ wave: 'square', from: 420, to: 280, length: 0.035, gain: 0.08 }],
  blip: [{ wave: 'square', from: 660, to: 990, length: 0.08, gain: 0.08 }],
  dry: [{ wave: 'square', from: 1500, to: 900, length: 0.03, gain: 0.12 }],
  door: [{ wave: 'sawtooth', from: 180, to: 250, length: 0.26, gain: 0.05, attack: 0.05 }, { wave: 'noise', from: 0, length: 0.1, gain: 0.24, filter: 'lowpass', cutoff: 640, delay: 0.2 }],
  groan: [{ wave: 'sawtooth', from: 92, to: 62, length: 1, gain: 0.2, attack: 0.25, filter: 'bandpass', cutoff: 520, q: 3 }, { wave: 'sawtooth', from: 97, to: 71, length: 0.9, gain: 0.15, attack: 0.3, filter: 'bandpass', cutoff: 840, q: 4 }],
  snarl: [{ wave: 'sawtooth', from: 150, to: 80, length: 0.36, gain: 0.26, attack: 0.05, filter: 'bandpass', cutoff: 720, q: 2.4 }, { wave: 'noise', from: 0, length: 0.3, gain: 0.16, filter: 'bandpass', cutoff: 1200 }],
  scream: [{ wave: 'sawtooth', from: 620, to: 1240, length: 1.3, gain: 0.3, attack: 0.12, filter: 'bandpass', cutoff: 1700, q: 1.6 }, { wave: 'square', from: 655, to: 1150, length: 1.2, gain: 0.12, attack: 0.1 }],
  hurt: [{ wave: 'sine', from: 180, to: 60, length: 0.2, gain: 0.7 }, { wave: 'noise', from: 0, length: 0.12, gain: 0.5, filter: 'lowpass', cutoff: 900 }],
  siren: [{ wave: 'sawtooth', from: 220, to: 470, length: 2.1, gain: 0.22, attack: 0.6, filter: 'lowpass', cutoff: 1300 }, { wave: 'sawtooth', from: 470, to: 200, length: 2.4, gain: 0.22, attack: 0.1, delay: 2, filter: 'lowpass', cutoff: 1300 }],
  eat: [{ wave: 'noise', from: 0, length: 0.07, gain: 0.25, filter: 'bandpass', cutoff: 1300 }, { wave: 'noise', from: 0, length: 0.07, gain: 0.25, filter: 'bandpass', cutoff: 1100, delay: 0.14 }],
};
export type LoopId = 'wind' | 'rain' | 'engine' | 'fire' | 'dread';
export const LOOPS: Readonly<Record<LoopId, { wave: OscillatorType | 'noise'; pitch: number; cutoff: number; q: number; wobble: number; gain: number }>> = {
  wind: { wave: 'noise', pitch: 0, cutoff: 380, q: 1.2, wobble: 0.13, gain: 0.16 },
  rain: { wave: 'noise', pitch: 0, cutoff: 3200, q: 0.3, wobble: 0.05, gain: 0.15 },
  engine: { wave: 'sawtooth', pitch: 46, cutoff: 260, q: 1.4, wobble: 9, gain: 0.3 },
  fire: { wave: 'noise', pitch: 0, cutoff: 900, q: 0.8, wobble: 7, gain: 0.07 },
  dread: { wave: 'sawtooth', pitch: 41, cutoff: 190, q: 3, wobble: 0.6, gain: 0.3 },
};
