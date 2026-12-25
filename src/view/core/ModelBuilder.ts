import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Rng } from '../../domain/core/Rng';
import { KIND, type Kind } from './kinds';

export interface Surface { readonly kind: Kind; readonly color: number; readonly wear: number; readonly glow: number; readonly rough: number }
export interface Placement { rx?: number; ry?: number; rz?: number; /** Irregolarità dei vertici. */ bend?: number; bevel?: number; open?: boolean; seg?: number; arc?: number }

/** Tre misure: una posizione, o le dimensioni di un pezzo. */
export type Triple = readonly [number, number, number];
export interface Turn { rx?: number; ry?: number; rz?: number; scale?: number }

const surface = (kind: Kind, wear: number, rough: number, glow = 0) => (color: number, w = wear, r = rough): Surface => ({ kind, color, wear: w, glow, rough: r });
export const metal = surface(KIND.metal, 0.55, 0.5);
export const wood = surface(KIND.wood, 0.5, 0.88);
export const stone = surface(KIND.stone, 0.4, 0.95);
export const cloth = surface(KIND.cloth, 0.5, 0.97);
export const leaf = surface(KIND.foliage, 0.3, 0.9);
export const glass = surface(KIND.glass, 0.5, 0.12);
export const plain = surface(KIND.plain, 0.3, 0.7);
export const skin = surface(KIND.skin, 0.6, 0.75);
export const leather = surface(KIND.leather, 0.6, 0.55);
export const glow = (color: number, power = 3): Surface => ({ kind: KIND.plain, color, wear: 0, glow: power, rough: 0.5 });

/** Parallelepipedo con spigoli smussati; gli smussi prendono una tinta più chiara, come vernice consumata. */
function chamferBox(w: number, h: number, d: number, bevel: number): { geometry: THREE.BufferGeometry; edge: Float32Array } {
  const half = [w / 2, h / 2, d / 2];
  const b = Math.min(bevel, ...half.map((v) => v * 0.45));
  const positions: number[] = [];
  const edges: number[] = [];
  const corner = (signs: number[], axis: number): number[] => signs.map((s, i) => s * (i === axis ? half[i] : half[i] - b));
  const push = (points: number[][], outward: number[], isEdge: number): void => {
    const [p, q, r] = points.map((v) => new THREE.Vector3(...(v as [number, number, number])));
    const normal = q.clone().sub(p).cross(r.clone().sub(p));
    const order = normal.dot(new THREE.Vector3(...(outward as [number, number, number]))) > 0 ? points : [...points].reverse();
    for (let i = 1; i < order.length - 1; i++) {
      positions.push(...order[0], ...order[i], ...order[i + 1]);
      edges.push(isEdge, isEdge, isEdge);
    }
  };
  for (let axis = 0; axis < 3; axis++) {
    const u = (axis + 1) % 3;
    const v = (axis + 2) % 3;
    for (const s of [-1, 1]) {
      const at = (su: number, sv: number): number[] => { const signs = [0, 0, 0]; signs[axis] = s; signs[u] = su; signs[v] = sv; return corner(signs, axis); };
      const out = [0, 0, 0];
      out[axis] = s;
      push([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], out, 0);
      for (const t of [-1, 1]) {
        const mk = (along: number, face: number): number[] => { const signs = [0, 0, 0]; signs[axis] = s; signs[u] = t; signs[v] = along; return corner(signs, face); };
        const outward = [0, 0, 0];
        outward[axis] = s;
        outward[u] = t;
        push([mk(-1, axis), mk(1, axis), mk(1, u), mk(-1, u)], outward, 1);
      }
    }
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const signs = [sx, sy, sz];
    push([corner(signs, 0), corner(signs, 1), corner(signs, 2)], signs, 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return { geometry, edge: new Float32Array(edges) };
}

/** Coordinate della grana in metri, con la venatura lungo il lato maggiore. */
function grainUv(geometry: THREE.BufferGeometry): void {
  geometry.computeBoundingBox();
  const size = geometry.boundingBox!.getSize(new THREE.Vector3()).toArray();
  const long = size.indexOf(Math.max(...size));
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    const p = [position.getX(i), position.getY(i), position.getZ(i)];
    const n = [normal.getX(i), normal.getY(i), normal.getZ(i)].map(Math.abs);
    const facing = n.indexOf(Math.max(...n));
    const axes = [0, 1, 2].filter((a) => a !== facing);
    const u = axes.includes(long) ? long : axes[0];
    const v = axes.find((a) => a !== u)!;
    uv[i * 2] = p[u];
    uv[i * 2 + 1] = p[v] + p[facing] * 0.31;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/** Compone un modello da pezzi semplici in un'unica geometria. `y` è sempre la base del pezzo. */
export class ModelBuilder {
  private readonly parts: THREE.BufferGeometry[] = [];
  private readonly rng: Rng;
  private readonly stack: THREE.Matrix4[] = [new THREE.Matrix4()];
  /** `grounded`: scurisce verso terra. Falso per ciò che si tiene in mano o si muove. */
  constructor(seed = 1, private readonly grounded = true) { this.rng = new Rng(seed * 7919); }

  /** Il sistema di riferimento in cui si sta disegnando. */
  private get frame(): THREE.Matrix4 { return this.stack.at(-1) as THREE.Matrix4; }

  rand(min: number, max: number): number { return this.rng.range(min, max); }

  /**
   * Disegna dentro un sistema di riferimento spostato e ruotato.
   * Prima inclina (rx), poi orienta attorno alla verticale (ry): così una raggiera si apre in tutte le direzioni.
   */
  at(position: Triple, draw: () => void, { rx = 0, ry = 0, rz = 0, scale = 1 }: Turn = {}): this {
    const local = new THREE.Matrix4().compose(new THREE.Vector3(...position), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(scale, scale, scale));
    this.stack.push(this.frame.clone().multiply(local));
    draw();
    this.stack.pop();
    return this;
  }

  /** Misure: larghezza, altezza, profondità. */
  box([w, h, d]: Triple, [x, y, z]: Triple, s: Surface, p: Placement = {}): this {
    const { geometry, edge } = chamferBox(w, h, d, p.bevel ?? 0.022);
    return this.add(geometry, [x, y + h / 2, z], s, p, edge);
  }
  /** Misure: raggio in alto, raggio in basso, altezza. */
  cyl([top, bottom, h]: Triple, [x, y, z]: Triple, s: Surface, p: Placement = {}): this {
    return this.add(new THREE.CylinderGeometry(top, bottom, h, p.seg ?? 12, 1, p.open ?? false, 0, p.arc ?? Math.PI * 2), [x, y + h / 2, z], s, p);
  }
  ball(r: number, position: Triple, s: Surface, p: Placement & { sy?: number; sz?: number } = {}): this {
    const geometry = new THREE.SphereGeometry(r, p.seg ?? 12, Math.ceil((p.seg ?? 12) * 0.7));
    geometry.scale(1, p.sy ?? 1, p.sz ?? 1);
    geometry.computeVertexNormals();
    return this.add(geometry, position, s, p);
  }
  rock(r: number, position: Triple, s: Surface, p: Placement & { sy?: number } = {}): this {
    const geometry = new THREE.IcosahedronGeometry(r, 0);
    geometry.scale(1, p.sy ?? 0.75, 1);
    return this.add(geometry, position, s, { bend: r * 0.35, ry: this.rand(0, 6), ...p });
  }
  ring(r: number, tube: number, position: Triple, s: Surface, p: Placement = {}): this {
    return this.add(new THREE.TorusGeometry(r, tube, 8, p.seg ?? 18, p.arc ?? Math.PI * 2), position, s, p);
  }
  tube(points: [number, number, number][], r: number, s: Surface, seg = 14): this {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    return this.add(new THREE.TubeGeometry(curve, seg, r, 6), [0, 0, 0], s, {});
  }
  /** Lamiera ondulata verticale, larga `w` e alta `h`. */
  corrugated(w: number, h: number, [x, y, z]: Triple, s: Surface, p: Placement = {}): this {
    const waves = Math.max(8, Math.round(w * 40));
    const geometry = new THREE.BoxGeometry(w, h, 0.012, waves, 1, 1);
    const position = geometry.getAttribute('position');
    for (let i = 0; i < position.count; i++) position.setZ(i, position.getZ(i) + Math.sin(position.getX(i) * 52) * 0.02);
    geometry.computeVertexNormals();
    return this.add(geometry, [x, y + h / 2, z], s, p);
  }
  /** Lama o sagoma piatta estrusa da un contorno 2D. */
  shape(outline: [number, number][], depth: number, position: Triple, s: Surface, p: Placement = {}): this {
    const geometry = new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([a, b]) => new THREE.Vector2(a, b))), { depth, bevelEnabled: false });
    geometry.translate(0, 0, -depth / 2);
    return this.add(geometry, position, s, p);
  }

  private add(source: THREE.BufferGeometry, position: Triple, s: Surface, p: Placement, edge?: Float32Array): this {
    const geometry = source.index ? source.toNonIndexed() : source;
    if (p.bend) this.bend(geometry, p.bend);
    grainUv(geometry);
    const local = new THREE.Matrix4().compose(new THREE.Vector3(...position), new THREE.Quaternion().setFromEuler(new THREE.Euler(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0)), new THREE.Vector3(1, 1, 1));
    geometry.applyMatrix4(local.premultiply(this.frame));
    this.paint(geometry, s, edge);
    this.parts.push(geometry);
    return this;
  }

  /** Sposta i vertici in modo coerente: quelli coincidenti si muovono insieme. */
  private bend(geometry: THREE.BufferGeometry, amount: number): void {
    const position = geometry.getAttribute('position');
    const moved = new Map<string, number[]>();
    for (let i = 0; i < position.count; i++) {
      const key = [position.getX(i), position.getY(i), position.getZ(i)].map((v) => v.toFixed(3)).join();
      const offset = moved.get(key) ?? [this.rand(-amount, amount), this.rand(-amount, amount), this.rand(-amount, amount)];
      moved.set(key, offset);
      position.setXYZ(i, position.getX(i) + offset[0], position.getY(i) + offset[1], position.getZ(i) + offset[2]);
    }
    geometry.computeVertexNormals();
  }

  /** Colore, usura e un'ombra finta verso terra e sotto i piani. */
  private paint(geometry: THREE.BufferGeometry, s: Surface, edge?: Float32Array): void {
    const position = geometry.getAttribute('position');
    const normal = geometry.getAttribute('normal');
    const base = new THREE.Color(s.color).offsetHSL(this.rand(-0.008, 0.008), this.rand(-0.03, 0.03), this.rand(-0.018, 0.018));
    const colors = new Float32Array(position.count * 3);
    const mats = new Float32Array(position.count * 4);
    for (let i = 0; i < position.count; i++) {
      const under = normal.getY(i) < -0.5 ? 0.6 : 1;
      const lift = this.grounded ? Math.min(1, Math.max(0, position.getY(i)) / 0.55) : 1;
      const shade = s.glow > 0 ? 1 : (0.62 + 0.38 * lift) * under;
      const worn = edge?.[i] ? 1.35 : 1;
      colors.set([base.r * shade * worn, base.g * shade * worn, base.b * shade * worn], i * 3);
      mats.set([s.kind, s.wear + (edge?.[i] ? 0.12 : 0), s.glow, s.rough], i * 4);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aMat', new THREE.BufferAttribute(mats, 4));
  }

  build(): THREE.BufferGeometry {
    const geometry = mergeGeometries(this.parts.map((part) => { part.morphAttributes = {}; return part; }));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
  }
}
