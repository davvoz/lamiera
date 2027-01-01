import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { QualityDef } from '../../config/graphics';
import { gradeShader } from './grade';

/** Renderer, scene and post-processing. Knows nothing about the game. */
export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 1, 140);
  readonly grade: ShaderPass;
  private readonly composer: EffectComposer;
  private readonly bloom: UnrealBloomPass;
  width = 1;
  height = 1;
  /** Pixels actually drawn per CSS pixel: those of the screen, up to what the quality allows. */
  ratio = 1;
  private screenRatio = 1;
  private maxRatio = Infinity;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance', antialias: false });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.42, 0.65, 1);
    this.composer.addPass(this.bloom);
    this.grade = new ShaderPass(gradeShader);
    this.composer.addPass(this.grade);
  }

  resize(width: number, height: number, ratio: number): void {
    Object.assign(this, { width, height, screenRatio: ratio });
    this.fit();
  }

  setQuality({ ratio, samples, bloom }: QualityDef): void {
    this.maxRatio = ratio;
    this.bloom.enabled = bloom;
    // The new number of samples is read when the targets are created again.
    [this.composer.renderTarget1, this.composer.renderTarget2].forEach((target) => { target.samples = samples; target.dispose(); });
    this.fit();
  }

  private fit(): void {
    const { width, height } = this;
    const ratio = Math.min(this.screenRatio, this.maxRatio);
    this.ratio = ratio;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  render(): void { this.composer.render(); }

  /**
   * Starts building the shaders that the lights now in the scene call for, without waiting. The function returned is to be called
   * at every frame: true once they can be used. The first thing asked of a shader waits for the graphics card, so it asks one per frame.
   */
  buildShaders(): () => boolean {
    const { info } = this.renderer;
    const known = new Set(info.programs);
    // Shaders also depend on where they draw.
    const before = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(this.composer.readBuffer);
    this.renderer.compile(this.scene, this.camera);
    this.renderer.setRenderTarget(before);
    const fresh = (info.programs ?? []).filter((program) => !known.has(program)) as unknown as { isReady(): boolean; getUniforms(): unknown }[];
    return () => {
      if (!fresh.every((program) => program.isReady())) return false;
      fresh.pop()?.getUniforms();
      return fresh.length === 0;
    };
  }

  /** Draws the hidden things as well: their shaders and geometries get ready now, not in the middle of a fight. To be followed by `render`. */
  rehearse(): void {
    const hidden: THREE.Object3D[] = [];
    this.scene.traverse((object) => { if (!object.visible) hidden.push(object); });
    hidden.forEach((object) => { object.visible = true; });
    this.render();
    hidden.forEach((object) => { object.visible = false; });
  }
}
