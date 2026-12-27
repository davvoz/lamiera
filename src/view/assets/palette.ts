import { cloth, glass, glow, leaf, metal, plain, stone, wood } from '../core/ModelBuilder';

/** Palette of the world: warm rust, faded paints, a single vivid red. */
export const P = {
  plank: wood(0x8f6b45), plankDark: wood(0x5e4530), plankPale: wood(0xab8d63), bark: wood(0x4a3c30, 0.7), log: wood(0x6b4f35),
  rust: metal(0x6b4433, 0.75), steel: metal(0x74777a, 0.45), dark: metal(0x34343a, 0.4), black: metal(0x1d1c20, 0.25, 0.45),
  teal: metal(0x3f7f7a, 0.55), mustard: metal(0xc8932c, 0.5), red: metal(0xa8362a, 0.5), cream: metal(0xc9bfa2, 0.5), olive: metal(0x66703f, 0.5), blue: metal(0x416184, 0.55),
  bright: metal(0xa9adb0, 0.18, 0.32), brass: metal(0xb98a3c, 0.3, 0.35), copper: metal(0xa85c34, 0.25, 0.35),
  concrete: stone(0x8d877c), concreteDark: stone(0x615d56), brick: stone(0x7d4a3a), brickPale: stone(0xa77a5c), mortar: stone(0x9a9083), plaster: stone(0xb4a58a),
  rubber: plain(0x1f1e20, 0.3, 0.92), ink: plain(0x141316, 0, 0.8), plasticBlue: plain(0x35698c, 0.3, 0.55), plasticRed: plain(0xb23a2c, 0.3, 0.55), plasticGrey: plain(0x8b8578, 0.3, 0.6), paper: plain(0xd8cba6, 0.3, 0.9), soil: stone(0x3b2a1e), earth: stone(0x5f452f), pit: stone(0x241810), sand: stone(0xbfa06a), clay: stone(0x9c5b3c), terracotta: stone(0x9a4f36), terracottaDark: stone(0x7c3d2c),
  canvas: cloth(0x9b8a66), sackPale: cloth(0xb09d74), clothRed: cloth(0xa2392c), clothBlue: cloth(0x3f5871), clothGreen: cloth(0x5c6b45), clothDark: cloth(0x37322f), clothCream: cloth(0xcdbd98), rope: cloth(0xa88a58),
  green: leaf(0x63803a), greenDark: leaf(0x3f5a2c), straw: leaf(0xa98f4e), needle: leaf(0x4b5236),
  pane: glass(0x6f9a9c), paneDark: glass(0x1b2628), bottle: glass(0x4f7f4a), bottleBrown: glass(0x7a4a20),
  ember: glow(0xff5a14, 4), warm: glow(0xffb45a, 5), white: glow(0xfff0d0, 5), phosphor: glow(0x5dffa0, 2.6), pink: glow(0xff3d7a, 4.5), cyan: glow(0x46d6ff, 3), lampRed: glow(0xff3020, 4), amber: glow(0xffa020, 3), pus: glow(0xb2d63c, 1.1),
};
