import * as THREE from 'three';
import { lerp } from '../../domain/core/math';
import type { World } from '../../domain/World';
import { resizeShadow } from '../core/shadows';
import type { Stage } from '../core/Stage';
import { shared } from '../core/uniforms';
import { type Mood, MOODS } from './palettes';

const SHADOW_SPAN = 19;

/** Sun, moon, sky, fog and overall color, according to hour and weather. */
export class Atmosphere {
  private readonly sun = new THREE.DirectionalLight(0xffffff, 1);
  private readonly hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
  private readonly fog = new THREE.FogExp2(0x000000, 0.012);
  private readonly tones = { a: new THREE.Color(), b: new THREE.Color() };
  private storm = 0;
  private mist = 0;

  constructor(private readonly stage: Stage) {
    const { scene } = stage;
    Object.assign(this.sun.shadow.camera, { left: -SHADOW_SPAN, right: SHADOW_SPAN, top: SHADOW_SPAN, bottom: -SHADOW_SPAN, near: 1, far: 90 });
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.03;
    this.sun.shadow.radius = 2.2;
    scene.add(this.sun, this.sun.target, this.hemi);
    scene.fog = this.fog;
    scene.background = new THREE.Color();
    scene.environment = this.skyEnvironment();
  }

  /** Side of the shadow map in texels; 0 for no shadow. */
  setShadow(size: number): void { resizeShadow(this.sun, size); }

  /** A painted sky to reflect: warm horizon, cold zenith. */
  private skyEnvironment(): THREE.Texture {
    const sky = new THREE.Scene();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vDir; void main() { float h = vDir.y; vec3 c = mix(vec3(0.95, 0.62, 0.36), vec3(0.32, 0.42, 0.5), smoothstep(0.0, 0.55, h));
        c = mix(vec3(0.09, 0.07, 0.055), c, smoothstep(-0.08, 0.06, h)); c += vec3(3.0, 2.1, 1.2) * pow(max(dot(vDir, normalize(vec3(-0.5, 0.45, 0.4))), 0.0), 40.0); gl_FragColor = vec4(c, 1.0); }`,
    }));
    sky.add(dome);
    const generator = new THREE.PMREMGenerator(this.stage.renderer);
    const { texture } = generator.fromScene(sky, 0.03);
    generator.dispose();
    return texture;
  }

  update(world: World, focus: THREE.Vector3, dt: number): void {
    const { hour } = world.clock;
    const next = MOODS.findIndex((m) => m.hour > hour);
    const [a, b] = [MOODS[next - 1], MOODS[next]];
    const t = (hour - a.hour) / (b.hour - a.hour);
    const { state } = world.weather;
    const ease = 1 - Math.exp(-dt * 0.4);
    this.storm += (Number(state === 'rain') - this.storm) * ease;
    this.mist += (Number(state === 'fog') - this.mist) * ease;
    const overcast = Math.max(this.storm, this.mist * 0.8);

    this.sun.color.copy(this.mix('sun', a, b, t));
    this.sun.intensity = lerp(a.sunPower, b.sunPower, t) * (1 - overcast * 0.68);
    this.hemi.color.copy(this.mix('sky', a, b, t));
    this.hemi.groundColor.copy(this.mix('ground', a, b, t));
    this.hemi.intensity = lerp(a.ambient, b.ambient, t) * (1 + overcast * 0.25);
    this.fog.color.copy(this.mix('fog', a, b, t));
    this.fog.density = 0.009 + this.storm * 0.008 + this.mist * 0.034;
    (this.stage.scene.background as THREE.Color).copy(this.fog.color);
    this.stage.scene.environmentIntensity = 0.08 + 0.42 * world.clock.daylight * (1 - overcast * 0.4);
    this.placeSun(world, focus);

    const { uniforms } = this.stage.grade;
    uniforms.uExposure.value = lerp(a.exposure, b.exposure, t);
    uniforms.uTint.value.copy(this.mix('tint', a, b, t));
    uniforms.uSaturation.value = lerp(a.saturation, b.saturation, t) * (1 - overcast * 0.18);
    shared.uWet.value += ((state === 'rain' ? 1 : 0) - shared.uWet.value) * (1 - Math.exp(-dt * 0.12));
    shared.uRim.value = lerp(0.6, 0.13, world.clock.daylight);
    shared.uWind.value = world.weather.wind;
  }

  private mix(key: 'sun' | 'sky' | 'ground' | 'fog' | 'tint', a: Mood, b: Mood, t: number): THREE.Color {
    return this.tones.a.setHex(a[key]).lerp(this.tones.b.setHex(b[key]), t);
  }

  /** The sun crosses the sky; at night a still moon replaces it. The shadow advances in texel steps so as not to shimmer. */
  private placeSun(world: World, focus: THREE.Vector3): void {
    const { hour, isNight } = world.clock;
    const swing = isNight ? 0.35 : ((hour - 13) / 7.5) * 1.05;
    const direction = new THREE.Vector3(Math.sin(swing) * 1.05, isNight ? 1.15 : 0.45 + Math.cos(swing) * 0.75, 0.62).normalize();
    const texel = (SHADOW_SPAN * 2) / this.sun.shadow.mapSize.x;
    const x = Math.round(focus.x / texel) * texel;
    const z = Math.round((focus.z - 2) / texel) * texel;
    this.sun.target.position.set(x, 0, z);
    this.sun.position.set(x, 0, z).addScaledVector(direction, 45);
    this.sun.target.updateMatrixWorld();
  }
}
