import * as THREE from 'three';
import { createGrunge } from './grunge';

/** Valori condivisi da tutti gli shader: aggiornarne uno li aggiorna ovunque. */
export const shared = {
  uGrunge: { value: createGrunge() as THREE.Texture },
  uTime: { value: 0 },
  uWind: { value: 0.6 },
  uWet: { value: 0 },
  /** Luce del cielo sui contorni dei personaggi: di notte li stacca dal buio, di giorno si nota appena. */
  uRim: { value: 0.15 },
  /** xy: giocatore sullo schermo in pixel, z: raggio del taglio, w: distanza dalla camera. */
  uCut: { value: new THREE.Vector4(0, 0, 0, 0) },
};
