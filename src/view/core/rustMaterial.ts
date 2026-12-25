import * as THREE from 'three';
import { shared } from './uniforms';

const VERTEX_HEAD = /* glsl */ `
attribute vec4 aMat;
attribute vec4 iState;
varying vec4 vMat;
varying vec4 vState;
varying vec2 vGrain;
varying vec3 vWorld;
uniform float uTime;
uniform float uWind;
`;

const VERTEX_BODY = /* glsl */ `
vMat = aMat;
vState = iState;
vec3 origin = vec3(0.0);
#ifdef USE_INSTANCING
  origin = vec3(instanceMatrix[3]);
#endif
vGrain = uv + origin.xz * 0.37;
if (aMat.x > 4.5 && aMat.x < 5.5) {
  float sway = sin(uTime * 1.9 + origin.x * 0.7 + origin.z * 0.5 + transformed.y) * uWind * 0.035;
  transformed.x += sway * transformed.y;
  transformed.z += sway * 0.6 * transformed.y;
}
`;

const FRAGMENT_HEAD = /* glsl */ `
uniform sampler2D uGrunge;
uniform float uGlow;
uniform float uWet;
uniform vec4 uCut;
uniform float uCutOn;
uniform float uFade;
varying vec4 vMat;
varying vec4 vState;
varying vec2 vGrain;
varying vec3 vWorld;
float surfRough;
float surfMetal;
float surfHeight;
float ditherAt(vec2 p) { return fract(52.9829189 * fract(dot(floor(p), vec2(0.06711056, 0.00583715)))); }

// Pelle morta: chiazze livide, vene scure, piaghe umide.
vec3 flesh(vec3 paint, float wear, vec4 wide, vec4 fine) {
  float vein = 1.0 - smoothstep(0.0, 0.5, texture2D(uGrunge, vGrain * 0.85 + 0.21).b);
  float sore = smoothstep(0.6, 0.76, wide.r * 0.55 + fine.g * 0.45) * wear;
  vec3 livid = mix(paint * vec3(0.72, 0.66, 0.78), paint * vec3(1.16, 1.1, 0.92), smoothstep(0.3, 0.7, wide.g));
  livid = mix(livid, paint * vec3(0.42, 0.4, 0.5), vein * 0.55 * wear);
  surfRough = mix(vMat.w, 0.36, sore);
  surfHeight = fine.g * 0.55 - sore * 0.5 + vein * 0.25;
  return mix(livid * (0.78 + 0.36 * fine.g), vec3(0.16, 0.022, 0.018), sore * 0.85);
}

vec3 weather(vec3 paint, float kind, float wear) {
  vec4 wide = texture2D(uGrunge, vGrain * 0.31);
  vec4 fine = texture2D(uGrunge, vGrain * 1.3 + 0.37);
  surfRough = vMat.w;
  surfMetal = 0.0;
  surfHeight = fine.g * 0.35;
  if (kind < 0.5) return paint * (0.86 + 0.28 * fine.g);
  if (kind < 1.5) {
    float edge = mix(0.9, 0.42, clamp(wear, 0.0, 1.0));
    float rust = smoothstep(edge - 0.1, edge + 0.07, wide.r * 0.62 + fine.g * 0.38);
    float chipped = smoothstep(edge - 0.17, edge - 0.09, wide.r * 0.62 + fine.g * 0.38) * (1.0 - rust);
    vec3 rustTone = mix(vec3(0.105, 0.036, 0.016), vec3(0.27, 0.105, 0.038), fine.g * 0.75 + wide.a * 0.3);
    vec3 coat = paint * (0.78 + 0.36 * wide.g) * (1.0 - 0.35 * smoothstep(0.55, 0.9, fine.a) * wear);
    surfRough = mix(vMat.w, 0.93, rust);
    surfMetal = mix(0.42, 0.08, rust);
    surfHeight = rust * (0.4 + fine.g * 0.8) + (1.0 - rust) * 0.25;
    return mix(mix(coat, vec3(0.3, 0.27, 0.24), chipped * 0.7), rustTone, rust);
  }
  if (kind < 2.5) {
    float fibre = texture2D(uGrunge, vec2(vGrain.x * 0.35, vGrain.y * 0.9)).a;
    float knots = smoothstep(0.62, 0.8, wide.r);
    surfHeight = fibre * 0.9;
    vec3 aged = mix(paint, vec3(dot(paint, vec3(0.33))) * vec3(1.02, 0.98, 0.92), wear * 0.55);
    return aged * (0.5 + 0.78 * fibre) * (1.0 - 0.4 * knots * wear);
  }
  if (kind < 3.5) {
    float crack = 1.0 - smoothstep(0.0, 0.55, wide.b);
    surfHeight = fine.g * 0.8 - crack * 1.2;
    return paint * (0.62 + 0.42 * fine.g + 0.24 * wide.r) * (1.0 - 0.6 * crack * (0.3 + wear));
  }
  if (kind < 4.5) {
    float weave = sin(vGrain.x * 170.0) * sin(vGrain.y * 170.0) * 0.5 + 0.5;
    surfHeight = weave * 0.25 + wide.r;
    return paint * (0.72 + 0.16 * weave + 0.3 * wide.r) * (1.0 - 0.45 * smoothstep(0.5, 0.85, fine.r) * wear);
  }
  if (kind < 5.5) return paint * (0.7 + 0.6 * wide.g);
  if (kind < 6.5) {
    surfRough = vMat.w + fine.g * 0.18 * wear;
    surfMetal = 0.25;
    surfHeight = 0.0;
    return mix(paint, vec3(0.2, 0.17, 0.13), wear * smoothstep(0.45, 0.75, wide.r));
  }
  if (kind < 7.5) return flesh(paint, wear, wide, fine);
  float crease = 1.0 - smoothstep(0.0, 0.4, texture2D(uGrunge, vGrain * 0.9).b);
  float rubbed = smoothstep(0.5, 0.8, wide.g) * wear;
  surfRough = mix(vMat.w, 0.85, rubbed);
  surfHeight = fine.g * 0.45 - crease * 0.7;
  return mix(paint, paint * 1.9 + 0.012, rubbed * 0.55) * (0.72 + 0.4 * fine.g) * (1.0 - 0.45 * crease);
}

vec3 bump(vec3 n, vec3 eye, float amount) {
  vec3 dx = dFdx(eye);
  vec3 dy = dFdy(eye);
  float hx = dFdx(surfHeight);
  float hy = dFdy(surfHeight);
  vec3 r1 = cross(dy, n);
  vec3 r2 = cross(n, dx);
  float det = dot(dx, r1);
  vec3 grad = sign(det) * (hx * r1 + hy * r2) * amount;
  return normalize(max(abs(det), 1e-7) * n - grad);
}
`;

const CUTAWAY = /* glsl */ `
if (uFade < 0.01) discard;
if (uFade < 0.995 && ditherAt(gl_FragCoord.xy) > uFade) discard;
if (uCutOn > 0.5 && uCut.z > 1.0 && vWorld.y > 0.55) {
  float ahead = uCut.w - 1.0 / gl_FragCoord.w;
  float ring = distance(gl_FragCoord.xy, uCut.xy) / uCut.z;
  if (ahead > 0.9 && ditherAt(gl_FragCoord.xy) > smoothstep(0.55, 1.0, ring) + 0.1) discard;
}
`;

const COLOR = /* glsl */ `
float wearNow = clamp(vMat.y + vState.y * 0.5, 0.0, 1.0);
diffuseColor.rgb = weather(diffuseColor.rgb, floor(vMat.x + 0.5), wearNow);
diffuseColor.rgb *= 1.0 - vState.y * 0.35;
float upward = clamp(normalize(vNormalWorld).y, 0.0, 1.0);
diffuseColor.rgb *= 1.0 - uWet * 0.32;
surfRough = mix(surfRough, surfRough * mix(0.75, 0.35, upward), uWet);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.86, 0.7), vState.z);
`;

export interface RustMaterialOptions { cutaway?: boolean; glow?: number }

/** Materiale PBR unico: vernice, ruggine, venature e crepe sono calcolate dai vertici, senza texture per modello. */
export class RustMaterial extends THREE.MeshStandardMaterial {
  readonly own = { uGlow: { value: 0 }, uCutOn: { value: 0 }, uFade: { value: 1 } };

  constructor({ cutaway = false, glow = 0 }: RustMaterialOptions = {}) {
    super({ vertexColors: true, roughness: 1, metalness: 1 });
    this.own.uGlow.value = glow;
    this.own.uCutOn.value = Number(cutaway);
  }

  override onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms): void => {
    Object.assign(shader.uniforms, shared, this.own);
    shader.vertexShader = `${VERTEX_HEAD}varying vec3 vNormalWorld;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERTEX_BODY}`)
      .replace('#include <project_vertex>', /* glsl */ `#include <project_vertex>
        vec4 placed = vec4(transformed, 1.0);
        vec3 facing = objectNormal;
        #ifdef USE_INSTANCING
          placed = instanceMatrix * placed;
          facing = mat3(instanceMatrix) * facing;
        #endif
        vWorld = (modelMatrix * placed).xyz;
        vNormalWorld = mat3(modelMatrix) * facing;`);
    shader.fragmentShader = `${FRAGMENT_HEAD}varying vec3 vNormalWorld;\n${shader.fragmentShader}`
      .replace('#include <color_fragment>', `${CUTAWAY}\n#include <color_fragment>\n${COLOR}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(surfRough, 0.06, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = surfMetal;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = bump(normal, -vViewPosition, 0.011);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor.rgb * vMat.z * (vState.x + uGlow);');
  };

  override customProgramCacheKey(): string { return 'rust'; }
}
