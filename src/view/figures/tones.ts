import { cloth, glow, leather, metal, plain, skin } from '../core/ModelBuilder';

/** Surfaces of the characters. The almost white ones take their color from the individual. */
export const T = {
  flesh: skin(0xe6e2da, 0.75, 0.62), rawFlesh: skin(0x6e2a22, 0.8, 0.4), bone: plain(0xcfc3a2, 0.5, 0.6), tooth: plain(0xb9a878, 0.5, 0.45), socket: plain(0x0c0909, 0, 0.9),
  rag: cloth(0xe4dfd4, 0.85), ragHeavy: cloth(0xd6d0c4, 0.7), hair: cloth(0xe8e4dc, 0.5, 0.75),
  coat: cloth(0x64797a, 0.75), coatDark: cloth(0x465c5f, 0.7), scarf: cloth(0xb23524, 0.55), shirt: cloth(0x6d6350, 0.5), trousers: cloth(0x62584a, 0.6), pack: cloth(0x8f7c52, 0.55), roll: cloth(0x93402c, 0.65),
  hide: leather(0x5e3c27), hideDark: leather(0x2a1d16), glove: leather(0x5a3a24), boot: leather(0x463224), sole: plain(0x121011, 0.2, 0.9), rubber: plain(0x1f2022, 0.3, 0.62),
  steel: metal(0x7d8084, 0.45, 0.42), dark: metal(0x34343a, 0.4), rust: metal(0x6b4433, 0.8), brass: metal(0xb98a3c, 0.3, 0.35), hazard: metal(0xd09a2a, 0.36), red: metal(0xb03a2c, 0.4), olive: metal(0x66703f, 0.42), copper: metal(0xa85c34, 0.25, 0.35), white: metal(0xc9c2b0, 0.5),
  vest: cloth(0xc9671f, 0.7), band: cloth(0xd8d8c4, 0.5, 0.45), gown: cloth(0xa9b3a6, 0.85), overall: cloth(0xa8782a, 0.8), hood: cloth(0x4b3b28, 0.6), jacket: leather(0x2b211d, 0.8, 0.45), trainer: cloth(0x7d7568, 0.9), tubing: plain(0x8fae9a, 0.2, 0.3), black: metal(0x232227, 0.35, 0.5), tyre: plain(0x1a1a1b, 0.4, 0.85), blue: metal(0x4a7396, 0.4),
  bright: metal(0xa9adb0, 0.18, 0.32), pusEye: glow(0xc8e84a, 2.4),
  redAmber: glow(0xff5a14, 2.6), lens: glow(0xe07a10, 1.5), deadEye: glow(0xffa82a, 2.1), redEye: glow(0xff3020, 4), arc: glow(0x46d6ff, 3), pus: glow(0xa9cc38, 0.75), throat: glow(0xff3a20, 2.2), lamp: glow(0xffe2b0, 5),
} as const;
