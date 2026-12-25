import type { Triple } from '../core/ModelBuilder';
import type { Field } from './sdf';

export interface Mesh { readonly positions: number[]; readonly normals: number[]; readonly indices: number[] }

/** Gli otto angoli di una cella e i dodici spigoli che li uniscono. */
const CORNERS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1, (i >> 1) & 1, (i >> 2) & 1] as const);
const EDGES = CORNERS.flatMap((_, a) => [1, 2, 4].filter((bit) => (a & bit) === 0).map((bit) => [a, a | bit] as const));

const BLOCK = 4;
/** Diagonale del mezzo blocco, con un margine perché alcune distanze sono approssimate. */
const SAFETY = 2.3;

class Grid {
  readonly size: Triple;
  readonly values: Float32Array;
  readonly vertexOf: Int32Array;
  constructor(field: Field, readonly min: Triple, max: Triple, readonly cell: number) {
    this.size = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / cell) + 1) as unknown as Triple;
    const [nx, ny, nz] = this.size;
    this.values = new Float32Array(nx * ny * nz);
    this.vertexOf = new Int32Array(nx * ny * nz).fill(-1);
    for (let k = 0; k < nz; k += BLOCK) for (let j = 0; j < ny; j += BLOCK) for (let i = 0; i < nx; i += BLOCK) this.sampleBlock(field, i, j, k);
  }

  /** Un blocco lontano dalla superficie si riempie con un valore solo; gli altri si misurano punto per punto. */
  private sampleBlock(field: Field, i0: number, j0: number, k0: number): void {
    const { cell, min } = this;
    const [nx, ny, nz] = this.size;
    const half = ((BLOCK - 1) / 2) * cell;
    const middle = field(min[0] + i0 * cell + half, min[1] + j0 * cell + half, min[2] + k0 * cell + half);
    const uniform = Math.abs(middle) > half * SAFETY + cell;
    for (let k = k0; k < Math.min(nz, k0 + BLOCK); k++) for (let j = j0; j < Math.min(ny, j0 + BLOCK); j++) for (let i = i0; i < Math.min(nx, i0 + BLOCK); i++) {
      this.values[this.index(i, j, k)] = uniform ? middle : field(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
    }
  }
  index(i: number, j: number, k: number): number { return i + this.size[0] * (j + this.size[1] * k); }
}

/** Il punto della cella attraversato dalla superficie, o nulla se la superficie non passa di lì. */
function crossing(grid: Grid, i: number, j: number, k: number): Triple | null {
  const at = CORNERS.map(([x, y, z]) => grid.values[grid.index(i + x, j + y, k + z)]);
  const inside = at.filter((v) => v < 0).length;
  if (inside === 0 || inside === 8) return null;
  const sum = [0, 0, 0];
  let count = 0;
  for (const [a, b] of EDGES) {
    if (at[a] < 0 === at[b] < 0) continue;
    const t = at[a] / (at[a] - at[b]);
    for (let axis = 0; axis < 3; axis++) sum[axis] += CORNERS[a][axis] + (CORNERS[b][axis] - CORNERS[a][axis]) * t;
    count += 1;
  }
  const [x, y, z] = sum.map((v, axis) => grid.min[axis] + ([i, j, k][axis] + v / count) * grid.cell);
  return [x, y, z];
}

function slope(field: Field, here: number, x: number, y: number, z: number, e: number): Triple {
  const [gx, gy, gz] = [field(x + e, y, z) - here, field(x, y + e, z) - here, field(x, y, z + e) - here];
  const length = Math.hypot(gx, gy, gz) || 1;
  return [gx / length, gy / length, gz / length];
}

function placeVertices(field: Field, grid: Grid, mesh: Mesh): void {
  const [nx, ny, nz] = grid.size;
  const reach = grid.cell * 0.5;
  const probe = Math.min(0.006, reach);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const p = crossing(grid, i, j, k);
    if (!p) continue;
    grid.vertexOf[grid.index(i, j, k)] = mesh.positions.length / 3;
    // Un passo lungo la pendenza riporta il vertice sulla superficie vera.
    const here = field(...p);
    const n = slope(field, here, ...p, probe);
    const off = Math.max(-reach, Math.min(reach, here));
    mesh.positions.push(p[0] - n[0] * off, p[1] - n[1] * off, p[2] - n[2] * off);
    mesh.normals.push(...n);
  }
}

/** Il quadrato tra le quattro celle che toccano lo spigolo che parte da `at` lungo `axis`, se la superficie lo attraversa. */
function stitchEdge(grid: Grid, mesh: Mesh, at: number, axis: number, step: Triple): void {
  const here = grid.values[at] < 0;
  if (grid.values[at + step[axis]] < 0 === here) return;
  const [u, v] = [step[(axis + 1) % 3], step[(axis + 2) % 3]];
  const ring = [at - u - v, at - v, at, at - u].map((cell) => grid.vertexOf[cell]);
  const [a, b, c, d] = here ? ring : ring.reverse();
  mesh.indices.push(a, b, c, a, c, d);
}

function stitch(grid: Grid, mesh: Mesh): void {
  const [nx, ny, nz] = grid.size;
  const step: Triple = [1, nx, nx * ny];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    for (let axis = 0; axis < 3; axis++) stitchEdge(grid, mesh, grid.index(i, j, k), axis, step);
  }
}

/** Trasforma un volume in una pelle di triangoli regolari (surface nets). */
export function polygonise(field: Field, min: Triple, max: Triple, cell: number): Mesh {
  const pad = cell * 2;
  const grid = new Grid(field, [min[0] - pad, min[1] - pad, min[2] - pad], [max[0] + pad, max[1] + pad, max[2] + pad], cell);
  const mesh: Mesh = { positions: [], normals: [], indices: [] };
  placeVertices(field, grid, mesh);
  stitch(grid, mesh);
  return mesh;
}
