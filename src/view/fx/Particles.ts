import * as THREE from 'three';

export interface Spray {
  count: number; color: number; size: number; life: number;
  speed?: number; up?: number; gravity?: number; drag?: number; spread?: number; grow?: number; angle?: number; cone?: number; alpha?: number;
}

/** Riserva fissa di particelle. Una per la luce (additiva), una per la materia. */
export class Particles {
  private readonly position: THREE.BufferAttribute;
  private readonly tone: THREE.BufferAttribute;
  private readonly shape: THREE.BufferAttribute;
  private readonly velocity: Float32Array;
  private readonly physics: Float32Array;
  private cursor = 0;
  private readonly color = new THREE.Color();
  readonly material: THREE.ShaderMaterial;

  constructor(scene: THREE.Scene, private readonly capacity: number, additive: boolean) {
    const geometry = new THREE.BufferGeometry();
    this.position = new THREE.BufferAttribute(new Float32Array(capacity * 3), 3);
    this.tone = new THREE.BufferAttribute(new Float32Array(capacity * 4), 4);
    this.shape = new THREE.BufferAttribute(new Float32Array(capacity), 1);
    this.velocity = new Float32Array(capacity * 3);
    this.physics = new Float32Array(capacity * 6);
    geometry.setAttribute('position', this.position);
    geometry.setAttribute('aTone', this.tone);
    geometry.setAttribute('aSize', this.shape);
    this.material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uScale: { value: 1 } },
      vertexShader: 'attribute vec4 aTone; attribute float aSize; uniform float uScale; varying vec4 vTone; void main() { vTone = aTone; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uScale / -mv.z; }',
      fragmentShader: 'varying vec4 vTone; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = vTone.a * smoothstep(1.0, 0.15, d); if (a < 0.004) discard; gl_FragColor = vec4(vTone.rgb, a); }',
    });
    const points = new THREE.Points(geometry, this.material);
    points.frustumCulled = false;
    points.renderOrder = additive ? 6 : 5;
    scene.add(points);
  }

  emit(x: number, y: number, z: number, s: Spray): void {
    this.color.setHex(s.color);
    for (let i = 0; i < s.count; i++) {
      const n = this.cursor;
      this.cursor = (this.cursor + 1) % this.capacity;
      const direction = s.angle === undefined ? Math.random() * Math.PI * 2 : s.angle + (Math.random() - 0.5) * (s.cone ?? 1);
      const speed = (s.speed ?? 0) * (0.35 + Math.random() * 0.9);
      const spread = s.spread ?? 0.05;
      this.position.setXYZ(n, x + (Math.random() - 0.5) * spread, y + (Math.random() - 0.5) * spread, z + (Math.random() - 0.5) * spread);
      this.velocity.set([Math.cos(direction) * speed, (s.up ?? 0) * (0.5 + Math.random() * 0.8), Math.sin(direction) * speed], n * 3);
      const life = s.life * (0.65 + Math.random() * 0.6);
      this.physics.set([life, life, s.gravity ?? 0, s.drag ?? 1, s.size * (0.6 + Math.random() * 0.8), s.grow ?? 0], n * 6);
      this.tone.setXYZW(n, this.color.r, this.color.g, this.color.b, s.alpha ?? 1);
    }
  }

  update(dt: number, scale: number): void {
    this.material.uniforms.uScale.value = scale;
    const { velocity: v, physics: f } = this;
    for (let i = 0; i < this.capacity; i++) {
      const p = i * 6;
      if (f[p] <= 0) { this.shape.setX(i, 0); continue; }
      f[p] -= dt;
      const j = i * 3;
      const damping = Math.exp(-f[p + 3] * dt);
      v[j] *= damping;
      v[j + 1] = v[j + 1] * damping - f[p + 2] * dt;
      v[j + 2] *= damping;
      let y = this.position.getY(i) + v[j + 1] * dt;
      if (y < 0.03 && f[p + 2] > 0) { y = 0.03; v[j] *= 0.5; v[j + 1] *= -0.25; v[j + 2] *= 0.5; }
      this.position.setXYZ(i, this.position.getX(i) + v[j] * dt, y, this.position.getZ(i) + v[j + 2] * dt);
      const left = Math.max(0, f[p] / f[p + 1]);
      this.shape.setX(i, (f[p + 4] + f[p + 5] * (1 - left)) * Math.min(1, left * 3));
      this.tone.setW(i, this.tone.getW(i) * (left < 0.35 ? Math.exp(-dt * 6) : 1));
    }
    this.position.needsUpdate = true;
    this.shape.needsUpdate = true;
    this.tone.needsUpdate = true;
  }
}
