import * as THREE from 'three';
import { WORLD } from '../../config/balance';
import type { Structure } from '../../domain/model/Structure';
import type { World } from '../../domain/World';
import { shared } from '../core/uniforms';

const SCALE = 8;
const MARGIN = 40;

/** Single terrain: a mask says what is where, the shader blends dirt, grass, asphalt and concrete. */
export class GroundView {
  readonly mesh: THREE.Mesh;
  /** One texel per tile: where it is lit the ground is dug, and there is a hole. */
  private readonly holes = new THREE.DataTexture(new Uint8Array(WORLD.size ** 2), WORLD.size, WORLD.size, THREE.RedFormat);

  constructor(world: World) {
    const size = WORLD.size + MARGIN * 2;
    const geometry = new THREE.PlaneGeometry(size, size);
    geometry.rotateX(-Math.PI / 2);
    const material = new THREE.MeshStandardMaterial({ roughness: 1 });
    const mask = { value: this.paintMask(world) };
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, shared, { uMask: mask, uHoles: { value: this.holes }, uSize: { value: WORLD.size } });
      shader.vertexShader = `varying vec3 vWorld;\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = `${HEAD}\n${shader.fragmentShader}`
        .replace('#include <color_fragment>', BODY)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = groundRough;')
        .replace('#include <normal_fragment_maps>', NORMAL)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= cloud;');
    };
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(WORLD.size / 2, 0, WORLD.size / 2);
    mesh.receiveShadow = true;
    this.mesh = mesh;
    world.structures.forEach((s) => this.pierce(s, true));
    this.holes.needsUpdate = true;
    world.events.on('placed', ({ structure }) => this.pierce(structure, true));
    world.events.on('structureRemoved', ({ structure }) => this.pierce(structure, false));
  }

  private pierce({ def, rect }: Structure, open: boolean): void {
    if (!def.dug) return;
    (this.holes.image.data as Uint8Array)[rect.y * WORLD.size + rect.x] = open ? 255 : 0;
    this.holes.needsUpdate = true;
  }

  /** R asphalt, G grass, B concrete, A road markings. Soft edges thanks to the blur. */
  private paintMask(world: World): THREE.Texture {
    const n = WORLD.size;
    const layers = ['asphalt', 'grass', 'concrete'].map((kind) => this.layer(n, (ctx) => {
      ctx.fillStyle = '#fff';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (world.ground.get(x, y) === kind) ctx.fillRect(x * SCALE, y * SCALE, SCALE, SCALE);
    }, kind === 'grass' ? 13 : 1.4));
    const data = new Uint8Array((n * SCALE) ** 2 * 4);
    for (let i = 0; i < data.length; i += 4) data.set([layers[0][i], layers[1][i], layers[2][i], 255], i);
    const texture = new THREE.DataTexture(data, n * SCALE, n * SCALE, THREE.RGBAFormat);
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }

  private layer(n: number, draw: (ctx: CanvasRenderingContext2D) => void, blur: number): Uint8ClampedArray {
    const [raw, soft] = [document.createElement('canvas'), document.createElement('canvas')];
    for (const canvas of [raw, soft]) { canvas.width = n * SCALE; canvas.height = n * SCALE; }
    const rawContext = raw.getContext('2d')!;
    rawContext.fillStyle = '#000';
    rawContext.fillRect(0, 0, raw.width, raw.height);
    draw(rawContext);
    const context = soft.getContext('2d', { willReadFrequently: true })!;
    context.filter = `blur(${blur}px)`;
    context.drawImage(raw, 0, 0);
    return context.getImageData(0, 0, soft.width, soft.height).data;
  }
}

const HEAD = /* glsl */ `
uniform sampler2D uGrunge, uMask, uHoles;
uniform float uSize, uWet, uTime;
varying vec3 vWorld;
float groundRough;
float cloud;
// Center line stripes: horizontal at y=46, vertical at x=60.5, interrupted at the crossroads.
float stripes(vec2 p) {
  float across = (1.0 - smoothstep(0.05, 0.075, abs(p.y - 46.0))) * step(0.42, fract(p.x / 2.6)) * step(3.6, abs(p.x - 60.5));
  float along = (1.0 - smoothstep(0.05, 0.075, abs(p.x - 60.5))) * step(0.42, fract(p.y / 2.6)) * step(4.2, abs(p.y - 46.0));
  float edge = (1.0 - smoothstep(0.03, 0.05, abs(abs(p.y - 46.0) - 2.65))) * step(3.3, abs(p.x - 60.5)) + (1.0 - smoothstep(0.03, 0.05, abs(abs(p.x - 60.5) - 2.15))) * step(3.9, abs(p.y - 46.0));
  float inside = step(0.0, p.x) * step(p.x, uSize) * step(0.0, p.y) * step(p.y, uSize);
  return min(1.0, across + along + edge) * inside;
}`;

const BODY = /* glsl */ `
vec2 p = vWorld.xz;
if (texture2D(uHoles, p / uSize).r > 0.5) discard;
vec4 mask = texture2D(uMask, p / uSize);
vec4 big = texture2D(uGrunge, p * 0.021);
vec4 mid = texture2D(uGrunge, p * 0.09 + 0.2);
vec4 fine = texture2D(uGrunge, p * 0.43);
vec4 tiny = texture2D(uGrunge, p * 1.7);
float ragged = (mid.r - 0.5) * 0.7 + (fine.g - 0.5) * 0.35;
float grass = smoothstep(0.38, 0.62, mask.g + ragged * 0.8);
float road = smoothstep(0.42, 0.58, mask.r + ragged * 0.55);
float slab = smoothstep(0.42, 0.56, mask.b + ragged * 0.3);

vec3 dirt = mix(vec3(0.115, 0.075, 0.047), vec3(0.255, 0.178, 0.112), big.r * 0.45 + mid.g * 0.55);
dirt *= 0.72 + 0.5 * fine.g;
dirt = mix(dirt, vec3(0.33, 0.265, 0.19), smoothstep(0.62, 0.8, tiny.g) * 0.5);
float dryCrack = (1.0 - smoothstep(0.0, 0.4, fine.b)) * smoothstep(0.45, 0.7, big.r);
dirt *= 1.0 - dryCrack * 0.35;
vec3 col = dirt;

vec3 meadow = mix(vec3(0.1, 0.092, 0.038), vec3(0.235, 0.195, 0.088), fine.g * 0.6 + tiny.g * 0.5);
meadow = mix(meadow, vec3(0.085, 0.105, 0.043), smoothstep(0.45, 0.75, mid.r) * 0.6);
col = mix(col, meadow, grass * 0.88);

float crack = 1.0 - smoothstep(0.0, 0.32, mid.b);
float hair = (1.0 - smoothstep(0.0, 0.28, fine.b)) * smoothstep(0.4, 0.65, big.r);
vec3 tar = mix(vec3(0.052, 0.05, 0.051), vec3(0.105, 0.1, 0.096), mid.g * 0.6 + tiny.g * 0.5);
tar = mix(tar, vec3(0.036, 0.034, 0.036), smoothstep(0.6, 0.66, big.g * 0.5 + mid.r * 0.5));
tar = mix(tar, vec3(0.46, 0.4, 0.27), stripes(p) * smoothstep(0.34, 0.6, fine.g * 0.6 + mid.g * 0.55) * 0.85);
tar = mix(tar, dirt * 0.75, max(crack, hair * 0.8) * 0.85);
tar = mix(tar, dirt, smoothstep(0.58, 0.82, big.r + (mid.r - 0.5) * 0.5) * 0.65);
col = mix(col, tar, road);

vec2 joint = abs(fract(p / 2.0) - 0.5);
float seam = smoothstep(0.482, 0.494, max(joint.x, joint.y));
vec3 cement = mix(vec3(0.17, 0.158, 0.14), vec3(0.3, 0.282, 0.25), fine.g * 0.55 + mid.r * 0.5) * (1.0 - 0.55 * max(seam, crack * 0.8));
cement = mix(cement, vec3(0.05, 0.043, 0.038), smoothstep(0.66, 0.84, mid.r) * 0.55);
col = mix(col, cement, slab);

float puddleBase = big.r * 0.55 + mid.r * 0.45;
float puddle = smoothstep(0.66 - uWet * 0.16, 0.71 - uWet * 0.16, puddleBase) * mix(0.35, 1.0, max(road, slab)) * mix(0.55, 1.0, uWet) * (1.0 - grass);
col *= 1.0 - uWet * 0.38;
col = mix(col, col * 0.35 + vec3(0.006, 0.008, 0.009), puddle);
groundRough = mix(mix(0.96, 0.5, uWet), 0.07, puddle);

// Beyond the border the world fades into dust.
float beyond = max(max(-p.x, p.x - uSize), max(-p.y, p.y - uSize));
col *= 1.0 - smoothstep(0.0, 14.0, beyond) * 0.6;
cloud = 1.0 - 0.42 * smoothstep(0.42, 0.66, texture2D(uGrunge, p * 0.0065 + uTime * 0.0011).r);
diffuseColor.rgb = col;`;

const NORMAL = /* glsl */ `
#include <normal_fragment_maps>
// Slope read from the texture: it stays smooth even in grazing light.
vec2 slope = vec2(0.0);
for (int i = 0; i < 2; i++) {
  float freq = i == 0 ? 0.43 : 1.1;
  float here = texture2D(uGrunge, p * freq).g;
  slope += vec2(texture2D(uGrunge, p * freq + vec2(0.006, 0.0)).g - here, texture2D(uGrunge, p * freq + vec2(0.0, 0.006)).g - here);
}
float relief = mix(1.15, 0.55, max(road, slab)) * (1.0 - puddle);
normal = normalize((viewMatrix * vec4(normalize(vec3(-slope.x * relief, 1.0, -slope.y * relief)), 0.0)).xyz);`;
