import * as THREE from 'three';

const DROPS = 2600;
/** Rain that follows the camera: every drop falls back into the visible box, all in the shader. */
export class Rain {
  private readonly material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uFocus: { value: new THREE.Vector3() }, uAmount: { value: 0 } },
    vertexShader: `attribute float aTail; uniform float uTime; uniform vec3 uFocus; varying float vFade;
      void main() { vec3 span = vec3(30.0, 11.0, 26.0); vec3 p = position; p.y -= uTime * 17.0; p.x += uTime * 2.4;
        p = mod(p - uFocus + span * 0.5, span) - span * 0.5 + uFocus; p.y = mod(position.y - uTime * 17.0, span.y);
        p.y += aTail * 0.5; p.x -= aTail * 0.07; vFade = 0.13 + aTail * 0.22; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: 'uniform float uAmount; varying float vFade; void main() { gl_FragColor = vec4(0.66, 0.76, 0.84, vFade * uAmount); }',
  });
  private readonly lines: THREE.LineSegments;

  constructor(scene: THREE.Scene) {
    const position = new Float32Array(DROPS * 6);
    const tail = new Float32Array(DROPS * 2);
    for (let i = 0; i < DROPS; i++) {
      const p = [Math.random() * 30, Math.random() * 11, Math.random() * 26];
      position.set([...p, ...p], i * 6);
      tail[i * 2 + 1] = 1;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('aTail', new THREE.BufferAttribute(tail, 1));
    this.lines = new THREE.LineSegments(geometry, this.material);
    this.lines.frustumCulled = false;
    this.lines.renderOrder = 8;
    scene.add(this.lines);
  }

  update(amount: number, focus: THREE.Vector3, dt: number): void {
    const u = this.material.uniforms;
    u.uTime.value += dt;
    u.uFocus.value.set(focus.x, 0, focus.z);
    u.uAmount.value += (amount - u.uAmount.value) * (1 - Math.exp(-dt * 1.6));
    this.lines.visible = u.uAmount.value > 0.01;
  }
}
