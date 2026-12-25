import * as THREE from 'three';
import type { Palette } from './FigureCrowd';
import { type Gait, GAITS } from './gaits';

const shades = (...hex: number[]): THREE.Color[] => hex.map((c) => new THREE.Color(c));
/** Incarnati lividi e stracci spenti, uno sgargiante ogni tanto. */
const SKINS = shades(0xadb898, 0xa3a99a, 0xb8ae96, 0x94a599, 0x8b7d6c, 0xa8937f);
const SHIRTS = shades(0x8296a3, 0xa9543f, 0xa09972, 0x647c63, 0xbdb6a3, 0x786489, 0xbd9040, 0x60707f);
const TROUSERS = shades(0x56657a, 0x6e5f4d, 0x535c4a, 0x7a7064, 0x4a4a55);
const HAIR = shades(0x241c17, 0x3c2a1c, 0x57534e, 0x6b5a3c, 0x191719);

const palettes = new Map<number, Palette>();
/** I colori di un individuo, sempre gli stessi a parità di `look`. */
export function wardrobe(look: number): Palette {
  let palette = palettes.get(look);
  if (!palette) {
    const pick = (list: readonly THREE.Color[], spread: number): THREE.Color => list[Math.floor(look * spread) % list.length];
    palette = { skin: pick(SKINS, 613), cloth: pick(SHIRTS, 1009), trousers: pick(TROUSERS, 499), hair: pick(HAIR, 811) };
    palettes.set(look, palette);
  }
  return palette;
}

const WALKER_GAITS: readonly Gait[] = [GAITS.shamble, GAITS.stalk, GAITS.shamble];
const OWN_GAITS: Readonly<Record<string, Gait>> = { runner: GAITS.sprint, screamer: GAITS.stalk, saboteur: GAITS.prowl, bloated: GAITS.waddle, brute: GAITS.stomp, colossus: GAITS.stomp };
export const gaitOf = (kind: string, look: number): Gait => OWN_GAITS[kind] ?? WALKER_GAITS[Math.floor(look * 719) % WALKER_GAITS.length];
