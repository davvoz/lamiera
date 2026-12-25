import type { Triple } from '../core/ModelBuilder';

/** Distanza con segno da una superficie: negativa dentro, positiva fuori. */
export type Field = (x: number, y: number, z: number) => number;
/** Un volume e la scatola che lo contiene, nel proprio sistema di riferimento. */
export interface Solid { readonly field: Field; readonly min: Triple; readonly max: Triple }

export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const ramp = (from: number, to: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Unione morbida: entro `k` le due superfici si raccordano come carne. */
export function melt(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

export function ellipsoid([a, b, c]: Triple): Solid {
  const smallest = Math.min(a, b, c);
  const field: Field = (x, y, z) => {
    const near = Math.hypot(x / a, y / b, z / c);
    if (near < 1e-4) return -smallest;
    return (near * (near - 1)) / Math.hypot(x / (a * a), y / (b * b), z / (c * c));
  };
  return { field, min: [-a, -b, -c], max: [a, b, c] };
}

/** Un arto: due sfere di raggio diverso e il cono che le unisce. `flat` schiaccia la sezione in profondità. */
export function roundCone(from: Triple, to: Triple, startRadius: number, endRadius: number, flat = 1): Solid {
  const [ax, ay, az] = [from[0], from[1], from[2] / flat];
  const [dx, dy, dz] = [to[0] - ax, to[1] - ay, to[2] / flat - az];
  const length2 = Math.max(1e-8, dx * dx + dy * dy + dz * dz);
  const taper = startRadius - endRadius;
  const slope2 = Math.max(1e-8, length2 - taper * taper);
  const shrink = Math.min(1, flat);
  const field: Field = (x, y, z) => {
    const [px, py, pz] = [x - ax, y - ay, z / flat - az];
    const along = px * dx + py * dy + pz * dz;
    const [ex, ey, ez] = [px * length2 - dx * along, py * length2 - dy * along, pz * length2 - dz * along];
    const side2 = ex * ex + ey * ey + ez * ez;
    const before = along * along * length2;
    const past = (along - length2) * (along - length2) * length2;
    const k = Math.sign(taper) * taper * taper * side2;
    if (Math.sign(along - length2) * slope2 * past > k) return (Math.sqrt(side2 + past) / length2 - endRadius) * shrink;
    if (Math.sign(along) * slope2 * before < k) return (Math.sqrt(side2 + before) / length2 - startRadius) * shrink;
    return ((Math.sqrt(side2 * slope2 / length2) + along * taper) / length2 - startRadius) * shrink;
  };
  const r = Math.max(startRadius, endRadius);
  const bound = (pick: (a: number, b: number) => number, sign: number): Triple => [pick(from[0], to[0]) + sign * r, pick(from[1], to[1]) + sign * r, pick(from[2], to[2]) + sign * r * Math.max(1, flat)];
  return { field, min: bound(Math.min, -1), max: bound(Math.max, 1) };
}

/** Parallelepipedo dagli spigoli arrotondati; le misure sono metà dei lati, raccordo compreso. */
export function slab([a, b, c]: Triple, round: number): Solid {
  const field: Field = (x, y, z) => {
    const [qx, qy, qz] = [Math.abs(x) - a + round, Math.abs(y) - b + round, Math.abs(z) - c + round];
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - round;
  };
  return { field, min: [-a, -b, -c], max: [a, b, c] };
}

/** Anello orizzontale di sezione tonda: colletti, sciarpe, cinghie. `deep` allunga l'ovale in profondità. */
export function hoop(radius: number, tube: number, deep = 1): Solid {
  const field: Field = (x, y, z) => (Math.hypot(Math.hypot(x, z / deep) - radius, y) - tube) * Math.min(1, deep);
  const r = radius + tube;
  return { field, min: [-r, -tube, -r * deep], max: [r, tube, r * deep] };
}

export interface FlareShape { readonly top: number; readonly bottom: number; readonly height: number; readonly thick: number; readonly deep: number; /** Profondità del panneggio all'orlo. */ readonly drape: number }
/** Falda di stoffa: guscio a cono che scende da y = 0 e si apre in canne verticali. */
export function flare({ top, bottom, height, thick, deep, drape }: FlareShape): Solid {
  const field: Field = (x, y, z) => {
    const down = Math.min(1, Math.max(0, -y / height));
    const wave = Math.sin(Math.atan2(x, z) * 11 + noise(x * 4, y * 3, z * 4) * 1.5) * drape * down;
    const radius = mix(top, bottom, down) + wave;
    const shell = Math.abs(Math.hypot(x, z / deep) - radius) * Math.min(1, deep) * 0.9 - thick / 2;
    return Math.max(shell, y, -height - y);
  };
  const r = Math.max(top, bottom) + thick + drape;
  return { field, min: [-r, -height, -r * Math.max(1, deep)], max: [r, 0, r * Math.max(1, deep)] };
}

const lattice = (x: number, y: number, z: number): number => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
/** Rumore continuo tra -1 e 1: pieghe, strappi, carne guasta. */
export function noise(x: number, y: number, z: number): number {
  const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const ease = (t: number): number => t * t * (3 - 2 * t);
  const [fx, fy, fz] = [ease(x - ix), ease(y - iy), ease(z - iz)];
  const row = (j: number, k: number): number => mix(lattice(ix, iy + j, iz + k), lattice(ix + 1, iy + j, iz + k), fx);
  return mix(mix(row(0, 0), row(1, 0), fy), mix(row(0, 1), row(1, 1), fy), fz) * 2 - 1;
}
