import * as THREE from 'three';

/** Sviluppo della pellicola: esposizione, tono ACES, tinta, vignetta, grana, ferite. */
export const gradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uExposure: { value: 1 },
    uTint: { value: new THREE.Color(1, 1, 1) },
    uSaturation: { value: 1 },
    uHurt: { value: 0 },
    uSleep: { value: 0 },
    uShaken: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime, uExposure, uSaturation, uHurt, uSleep, uShaken;
    uniform vec3 uTint;
    varying vec2 vUv;
    vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453); }
    void main() {
      vec2 offset = (vUv - 0.5) * (0.0012 + uHurt * 0.006 + uShaken * 0.004 * (1.0 + sin(uTime * 2.3)));
      vec3 c = vec3(texture2D(tDiffuse, vUv + offset).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - offset).b);
      c = aces(c * uExposure * uTint);
      c = pow(c, vec3(1.0 / 2.2));
      float luma = dot(c, vec3(0.3, 0.59, 0.11));
      c = mix(vec3(luma), c, uSaturation * (1.0 - uShaken * 0.55));
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.35);
      c += mix(vec3(0.012, 0.02, 0.03), vec3(0.03, 0.015, -0.01), luma) * 0.8;
      float edge = length((vUv - 0.5) * vec2(1.05, 1.15));
      c *= 1.0 - smoothstep(0.42, 0.95, edge) * 0.62;
      c = mix(c, vec3(0.42, 0.03, 0.01), smoothstep(0.28, 0.85, edge) * uHurt);
      c *= 1.0 - uSleep * 0.78;
      c += (hash(gl_FragCoord.xy) - 0.5) * 0.028;
      gl_FragColor = vec4(c, 1.0);
    }`,
};
