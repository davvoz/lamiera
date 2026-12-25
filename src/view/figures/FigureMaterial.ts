import * as THREE from 'three';
import { RustMaterial } from '../core/rustMaterial';
import { BONES } from './rig';
import { DYES } from './Sculptor';

/** Ogni riga della tabella è un individuo: tre colonne per osso, poi lo stato, poi i suoi colori. */
export const ROW = { state: BONES.length * 3, dyes: BONES.length * 3 + 1, width: BONES.length * 3 + 1 + DYES.length } as const;

/** Muove ogni vertice con le sue due ossa, lette dalla tabella dell'individuo. */
const SKIN = /* glsl */ `
attribute vec4 aBind;
uniform sampler2D uTable;
vec4 cellAt(int column) { return texelFetch(uTable, ivec2(column, gl_InstanceID), 0); }
mat4 boneAt(float bone) {
  int c = int(bone + 0.5) * 3;
  return transpose(mat4(cellAt(c), cellAt(c + 1), cellAt(c + 2), vec4(0.0, 0.0, 0.0, 1.0)));
}
mat4 posedBone() {
  mat4 main = boneAt(aBind.x);
  return aBind.z < 0.01 ? main : main * (1.0 - aBind.z) + boneAt(aBind.y) * aBind.z;
}
`;

/** Alla distanza di gioco la trama non si vede: disegnarla fa solo sfarfallare. */
const WEAVE = 'float weave = 0.5;';
/** Polvere chiara su ciò che guarda in alto. */
const DUST = /* glsl */ `
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.235, 0.16), smoothstep(0.35, 0.75, texture2D(uGrunge, vGrain * 0.8 + 0.5).r) * (0.1 + 0.28 * upward * upward) * wearNow * step(vMat.z, 0.01));
`;
const GORE = /* glsl */ `
float splash = smoothstep(0.72, 0.4, texture2D(uGrunge, vGrain * 2.3 + 0.11).r * 0.6 + texture2D(uGrunge, vGrain * 5.0).g * 0.4 + 0.38 - vGore * 0.55) * step(0.01, vGore);
diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.11, 0.008, 0.006), vec3(0.2, 0.02, 0.014), texture2D(uGrunge, vGrain * 3.0).g), splash * 0.92);
surfRough = mix(surfRough, 0.32, splash);
`;

/** Un filo di cielo sui contorni: stacca le figure dal terreno, di giorno e di notte. */
const RIM = /* glsl */ `
#if NUM_HEMI_LIGHTS > 0
  float grazing = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.2);
  outgoingLight += hemisphereLights[0].skyColor * grazing * (0.35 + 0.65 * upward) * uRim;
#endif
#include <opaque_fragment>`;

/** Il materiale del mondo, su corpi che si piegano. Uno per modello: la tabella degli individui è sua. */
export class FigureMaterial extends RustMaterial {
  constructor(private readonly table: { value: THREE.Texture | null }) {
    super();
    const compileRust = this.onBeforeCompile;
    this.onBeforeCompile = (shader): void => {
      compileRust(shader);
      Object.assign(shader.uniforms, { uTable: this.table });
      shader.vertexShader = `${SKIN}attribute float aGore;\nvarying float vGore;\n${shader.vertexShader}`
        .replace('#include <beginnormal_vertex>', 'mat4 posed = posedBone();\nvec3 objectNormal = normalize(mat3(posed) * normal);')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = (posed * vec4(transformed, 1.0)).xyz;\nvGore = aGore;')
        .replace('attribute vec4 iState;', '')
        .replace('vState = iState;', `vState = cellAt(${ROW.state});`)
        .replace('vGrain = uv + origin.xz * 0.37;', 'vGrain = uv + vState.w;')
        .replace('#include <color_vertex>', `#include <color_vertex>\nvColor.rgb *= cellAt(${ROW.dyes} + int(aBind.w + 0.5)).rgb;`);
      shader.fragmentShader = `varying float vGore;\nuniform float uRim;\n${shader.fragmentShader}`
        .replace('float weave = sin(vGrain.x * 170.0) * sin(vGrain.y * 170.0) * 0.5 + 0.5;', WEAVE)
        .replace('diffuseColor.rgb *= 1.0 - uWet * 0.32;', `${DUST}${GORE}\ndiffuseColor.rgb *= 1.0 - uWet * 0.32;`)
        .replace('#include <opaque_fragment>', RIM);
    };
  }

  override customProgramCacheKey(): string { return 'figure'; }
}

/** La stessa deformazione, per la mappa delle ombre. */
export function figureShadow(table: { value: THREE.Texture | null }): THREE.MeshDepthMaterial {
  const material = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  material.onBeforeCompile = (shader): void => {
    shader.uniforms.uTable = table;
    shader.vertexShader = `${SKIN}\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = (posedBone() * vec4(transformed, 1.0)).xyz;');
  };
  material.customProgramCacheKey = (): string => 'figure-shadow';
  return material;
}
