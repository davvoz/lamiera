import * as THREE from 'three';
import { PitBehavior } from '../../domain/behaviors/pit';
import type { Structure } from '../../domain/model/Structure';
import { InstanceBatch } from '../core/InstanceBatch';
import { shared } from '../core/uniforms';
import { surfaceLevel } from './pits';

const CAPACITY = 1800;

/** What fills the trenches: rippling water, dark gasoline or embers. */
export class PitView {
  private readonly batch: InstanceBatch;
  private readonly matrix = new THREE.Matrix4();

  constructor(scene: THREE.Scene) {
    const plane = new THREE.PlaneGeometry(1.02, 1.02);
    plane.rotateX(-Math.PI / 2);
    this.batch = new InstanceBatch(scene, plane.toNonIndexed(), liquidMaterial(), CAPACITY, { castShadow: false });
  }

  update(visible: readonly Structure[]): void {
    this.batch.begin();
    visible.forEach((s) => {
      const pit = s.def.dug ? s.find(PitBehavior) : undefined;
      const level = pit ? surfaceLevel(pit) : null;
      if (pit && level !== null) this.batch.push(this.matrix.makeTranslation(s.x, level, s.y), undefined, Number(pit.burning), Number(pit.fuel > 0));
    });
    this.batch.end();
  }
}

/** The state of each tile says what is in it: x burning, y gasoline. The pattern follows the world, so joined tiles show no seams. */
function liquidMaterial(): THREE.Material {
  const material = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, transparent: true, envMapIntensity: 0.3 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = `attribute vec4 iState;\nvarying vec3 vWorld;\nvarying vec2 vPit;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\nvPit = iState.xy;');
    shader.fragmentShader = `${HEAD}\n${shader.fragmentShader}`
      .replace('#include <color_fragment>', BODY)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.12, 0.3, vPit.y), 0.95, vPit.x);')
      .replace('#include <normal_fragment_maps>', NORMAL)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vec3(1.25, 0.2, 0.02) * coals * vPit.x;');
  };
  return material;
}

const HEAD = /* glsl */ `
uniform sampler2D uGrunge;
uniform float uTime;
varying vec3 vWorld;
varying vec2 vPit;
float swell(vec2 p) { return texture2D(uGrunge, p * 0.31 + vec2(uTime * 0.012, uTime * 0.007)).g + texture2D(uGrunge, p * 0.52 - vec2(uTime * 0.009, uTime * 0.014)).g; }`;

const BODY = /* glsl */ `
vec2 p = vWorld.xz;
vec4 wide = texture2D(uGrunge, p * 0.12);
vec4 fine = texture2D(uGrunge, p * 0.6 + uTime * 0.004);
float crest = smoothstep(0.8, 1.5, swell(p * 1.6));
vec3 water = mix(vec3(0.02, 0.075, 0.085), vec3(0.05, 0.14, 0.14), wide.r) + crest * vec3(0.03, 0.055, 0.055);
// Gasoline: almost black, with an iridescent film.
float film = swell(p * 0.7) * 5.0 + wide.g * 4.0;
vec3 gasoline = vec3(0.022, 0.014, 0.016) + (0.5 + 0.5 * cos(film + vec3(0.0, 2.1, 4.2))) * 0.045 * smoothstep(0.35, 0.7, wide.g);
float coals = smoothstep(0.42, 0.72, fine.g * 0.6 + wide.r * 0.4 + 0.12 * sin(uTime * 3.0 + p.x * 4.0 + p.y * 3.0));
diffuseColor.rgb = mix(mix(water, gasoline, vPit.y), vec3(0.025, 0.02, 0.018), vPit.x);
diffuseColor.a = mix(0.9, 0.97, vPit.y);`;

const NORMAL = /* glsl */ `
#include <normal_fragment_maps>
float level = swell(p);
vec2 slope = vec2(swell(p + vec2(0.03, 0.0)) - level, swell(p + vec2(0.0, 0.03)) - level) * 1.1;
normal = normalize((viewMatrix * vec4(normalize(vec3(-slope.x, 1.0, -slope.y)), 0.0)).xyz);`;
