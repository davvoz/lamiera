import * as THREE from 'three';
import type { Point } from '../../domain/core/math';
import type { Zone } from '../../domain/systems/areas';

/** Zones joined into one shape: beyond these, the farthest from the cursor are left out. */
const MAX = 32;
/** Side of the sheet on which they are drawn, in tiles: wider than the view. */
const SHEET = 90;
const VERTEX = 'varying vec3 vW; void main() { vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }';
/** Distance from the joined shape: a sharp rim, a tint that fades inwards and, if asked, the rest of the ground in shade. */
const FRAGMENT = `
  uniform vec4 uRects[${MAX}]; uniform float uRadius; uniform int uCount; uniform float uShade; uniform vec3 uColor; varying vec3 vW;
  void main() {
    float d = 1e4;
    for (int i = 0; i < ${MAX}; i++) {
      if (i >= uCount) break;
      d = min(d, length(max(abs(vW.xz - uRects[i].xy) - uRects[i].zw, 0.0)) - uRadius);
    }
    float soft = fwidth(d) * 1.2;
    float rim = 1.0 - smoothstep(0.05, 0.05 + soft, abs(d));
    float tint = d < 0.0 ? 0.07 + 0.2 * smoothstep(-1.8, 0.0, d) : 0.0;
    float lit = max(rim * 0.95, tint);
    float alpha = d < 0.0 ? lit : max(lit, uShade);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(d < 0.0 ? uColor : uColor * rim, alpha);
  }`;

/** One area on the ground, made of all the zones that share it. */
export class AreaView {
  private readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly rects = Array.from({ length: MAX }, () => new THREE.Vector4());

  constructor(scene: THREE.Scene, color: number, height: number) {
    const plane = new THREE.PlaneGeometry(SHEET, SHEET);
    plane.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(plane, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, vertexShader: VERTEX, fragmentShader: FRAGMENT,
      uniforms: { uRects: { value: this.rects }, uRadius: { value: 0 }, uCount: { value: 0 }, uShade: { value: 0 }, uColor: { value: new THREE.Color(color) } },
    }));
    this.mesh.position.y = height;
    this.mesh.renderOrder = 3;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  /** All the zones have the same radius: they come from the same rule. `shade`: how dark what lies outside gets. */
  show(zones: readonly Zone[], cursor: Point, shade = 0): void {
    this.mesh.visible = zones.length > 0;
    if (zones.length === 0) return;
    const away = ({ x, y }: Zone): number => Math.hypot(x - cursor.x, y - cursor.y);
    const shown = zones.length > MAX ? zones.toSorted((a, b) => away(a) - away(b)).slice(0, MAX) : zones;
    shown.forEach(({ x, y, w, h }, i) => this.rects[i].set(x + w / 2, y + h / 2, w / 2, h / 2));
    const { uniforms } = this.mesh.material;
    uniforms.uRadius.value = zones[0].radius;
    uniforms.uCount.value = shown.length;
    uniforms.uShade.value = shade;
    this.mesh.position.x = cursor.x;
    this.mesh.position.z = cursor.y;
  }

  hide(): void { this.mesh.visible = false; }
}
