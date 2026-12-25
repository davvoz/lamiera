/** Luce del giorno per ora. Tra due momenti si interpola. */
export interface Mood { hour: number; sun: number; sunPower: number; sky: number; ground: number; ambient: number; fog: number; exposure: number; tint: number; saturation: number }

export const MOODS: readonly Mood[] = [
  { hour: 0, sun: 0x8fb0ff, sunPower: 1.25, sky: 0x5b78ae, ground: 0x262a3a, ambient: 1.1, fog: 0x0d1420, exposure: 1.0, tint: 0xdfe8ff, saturation: 0.86 },
  { hour: 4.6, sun: 0x8fb0ff, sunPower: 1.2, sky: 0x5b78ae, ground: 0x262a3a, ambient: 1.1, fog: 0x0f1622, exposure: 1.0, tint: 0xdfe8ff, saturation: 0.86 },
  { hour: 6, sun: 0xff9a5c, sunPower: 2.2, sky: 0x8d93b0, ground: 0x4a3830, ambient: 1.0, fog: 0x7a665c, exposure: 1.0, tint: 0xfff0e4, saturation: 0.98 },
  { hour: 8.5, sun: 0xffd2a0, sunPower: 3.5, sky: 0xa9b6bd, ground: 0x6b5540, ambient: 1.15, fog: 0xa8957c, exposure: 0.98, tint: 0xfff6ea, saturation: 1.02 },
  { hour: 13, sun: 0xffe6c4, sunPower: 4.0, sky: 0xb4bfc0, ground: 0x786149, ambient: 1.2, fog: 0xb4a48a, exposure: 0.92, tint: 0xfff4e2, saturation: 0.98 },
  { hour: 17.5, sun: 0xffb473, sunPower: 3.6, sky: 0xa6a0a0, ground: 0x6b4c36, ambient: 1.05, fog: 0xa3805c, exposure: 0.98, tint: 0xffefdc, saturation: 1 },
  { hour: 19.8, sun: 0xff8850, sunPower: 2.3, sky: 0x75688a, ground: 0x4a2f2c, ambient: 0.9, fog: 0x6a4238, exposure: 1.0, tint: 0xffe6d6, saturation: 0.98 },
  { hour: 21.4, sun: 0x8fb0ff, sunPower: 1.2, sky: 0x5b78ae, ground: 0x262a3a, ambient: 1.1, fog: 0x101725, exposure: 1.0, tint: 0xdfe8ff, saturation: 0.88 },
  { hour: 24, sun: 0x8fb0ff, sunPower: 1.25, sky: 0x5b78ae, ground: 0x262a3a, ambient: 1.1, fog: 0x0d1420, exposure: 1.0, tint: 0xdfe8ff, saturation: 0.86 },
];
