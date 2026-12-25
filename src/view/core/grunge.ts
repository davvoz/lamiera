import * as THREE from 'three';
import { Rng } from '../../domain/core/Rng';

const SIZE = 512;

/** Rumore a valori che si ripete senza giunture. */
function layer(rng: Rng, cellsX: number, cellsY: number): (u: number, v: number) => number {
  const lattice = Float32Array.from({ length: cellsX * cellsY }, () => rng.next());
  const smooth = (t: number): number => t * t * (3 - 2 * t);
  return (u, v) => {
    const x = u * cellsX;
    const y = v * cellsY;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = smooth(x - x0);
    const fy = smooth(y - y0);
    const at = (i: number, j: number): number => lattice[(j % cellsY) * cellsX + (i % cellsX)];
    const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx;
    const low = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
    return top + (low - top) * fy;
  };
}

function octaves(rng: Rng, cellsX: number, cellsY: number, count: number): (u: number, v: number) => number {
  const layers = Array.from({ length: count }, (_, i) => layer(rng, cellsX * 2 ** i, cellsY * 2 ** i));
  const total = 2 - 2 ** (1 - count);
  return (u, v) => layers.reduce((sum, sample, i) => sum + sample(u, v) / 2 ** i, 0) / total;
}

/** Un'unica texture di sporco: R macchie larghe, G grana fine, B crepe, A venature. Tutti i materiali nascono da qui. */
export function createGrunge(): THREE.DataTexture {
  const rng = new Rng(4711);
  const blotch = octaves(rng, 5, 5, 5);
  const grain = octaves(rng, 28, 28, 4);
  const crackA = octaves(rng, 6, 6, 4);
  const fibre = octaves(rng, 4, 48, 3);
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE;
      const v = y / SIZE;
      const i = (y * SIZE + x) * 4;
      data[i] = Math.min(255, Math.max(0, (blotch(u, v) - 0.5) * 2.1 + 0.5) * 255);
      data[i + 1] = Math.min(255, Math.max(0, (grain(u, v) - 0.5) * 1.9 + 0.5) * 255);
      data[i + 2] = Math.min(1, Math.abs(crackA(u, v) - 0.5) * 22) * 255;
      data[i + 3] = Math.min(255, Math.max(0, (fibre(u, v) - 0.5) * 2.2 + 0.5) * 255);
    }
  }
  const texture = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}
