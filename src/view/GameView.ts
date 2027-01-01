import { GRAPHICS, type QualityDef, type QualityId } from '../config/graphics';
import type { ResourceNode } from '../domain/model/ResourceNode';
import type { Structure } from '../domain/model/Structure';
import type { World } from '../domain/World';
import { ModelLibrary } from './assets/ModelLibrary';
import { catalogueIcons } from './catalogueIcons';
import { CameraRig } from './core/CameraRig';
import { Stage } from './core/Stage';
import { shared } from './core/uniforms';
import { Cables } from './fx/Cables';
import { Decals } from './fx/Decals';
import { Effects } from './fx/Effects';
import { LightPool } from './fx/LightPool';
import { Rain } from './fx/Rain';
import { IconForge } from './IconForge';
import { AreaView } from './world/AreaView';
import { Atmosphere } from './world/Atmosphere';
import { BuildGhost } from './world/BuildGhost';
import { CharacterView } from './world/CharacterView';
import { GroundView } from './world/GroundView';
import { NodeView } from './world/NodeView';
import { PitView } from './world/PitView';
import { ScenePicker } from './world/ScenePicker';
import { StructureView } from './world/StructureView';

const RADIUS = 21;
/** The same as in the texts that explain them. */
const AREA_COLORS = { own: 0xf2a83b, supply: 0x62acc9 } as const;
/** `roofs`: while building, roofs are hidden, unless you are working on them. */
export interface ViewState { building: boolean; roofs: boolean; lead: { x: number; y: number } }

/** Facade of the graphics: reads the world, reacts to its events, never changes it. */
export class GameView {
  readonly stage: Stage;
  readonly rig: CameraRig;
  readonly models = new ModelLibrary();
  readonly icons: IconForge;
  readonly ghost: BuildGhost;
  /** How far the structure being handled reaches and, in another colour, where there is power to connect to. */
  readonly areas: AreaView;
  readonly supply: AreaView;
  readonly picker: ScenePicker;
  private readonly atmosphere: Atmosphere;
  private readonly structures: StructureView;
  private readonly pits: PitView;
  private readonly nodes: NodeView;
  private readonly characters: CharacterView;
  private readonly decals: Decals;
  private readonly lights: LightPool;
  private readonly effects: Effects;
  private readonly cables: Cables;
  private readonly rain: Rain;
  private ground: GroundView | null = null;
  private time = 0;
  private world!: World;
  /** Everything has been drawn once at the current level. */
  private rehearsed = false;
  private quality: QualityDef | null = null;
  /** The level about to take over, as soon as its shaders are built. */
  private next: { quality: QualityDef; ready: () => boolean } | null = null;
  private readonly planned: number;

  constructor(canvas: HTMLCanvasElement) {
    this.stage = new Stage(canvas);
    const { scene } = this.stage;
    this.rig = new CameraRig(this.stage);
    this.atmosphere = new Atmosphere(this.stage);
    this.structures = new StructureView(scene, this.models);
    this.pits = new PitView(scene);
    this.nodes = new NodeView(scene, this.models);
    this.characters = new CharacterView(scene, this.models);
    this.decals = new Decals(scene);
    this.lights = new LightPool(scene);
    this.effects = new Effects(scene, this.models, this.rig, this.decals, this.lights);
    this.cables = new Cables(scene);
    this.rain = new Rain(scene);
    this.ghost = new BuildGhost(scene, this.models);
    this.supply = new AreaView(scene, AREA_COLORS.supply, 0.1);
    this.areas = new AreaView(scene, AREA_COLORS.own, 0.11);
    this.picker = new ScenePicker(this.stage, this.rig, this.models);
    this.icons = new IconForge(this.stage.renderer, this.models, scene.environment);
    this.icons.plan(catalogueIcons());
    this.planned = this.icons.pending;
  }

  /** How much is ready of what would otherwise make the game stutter, from 0 to 1. */
  get loaded(): number {
    if (this.rehearsed) return 1;
    return Math.min(0.99, (this.characters.loaded + Math.max(0, 1 - this.icons.pending / this.planned)) / 2);
  }

  /** The level asked for is not the one being drawn yet. */
  get changingQuality(): boolean { return this.next !== null; }

  /** Another number of lights means other shaders: they are built while the game goes on at the current level. */
  setQuality(id: QualityId): void {
    const quality = GRAPHICS[id];
    if (!this.quality) { this.applyQuality(quality); return; }
    this.applyLights(quality);
    this.next = { quality, ready: this.stage.buildShaders() };
    this.applyLights(this.quality);
  }

  private applyQuality(quality: QualityDef): void {
    this.quality = quality;
    this.next = null;
    this.rehearsed = false;
    this.stage.setQuality(quality);
    this.applyLights(quality);
  }

  private applyLights({ sunShadow, lamps, torchShadow }: QualityDef): void {
    this.atmosphere.setShadow(sunShadow);
    this.lights.setQuality(lamps, torchShadow);
  }

  /** Attaches a new or loaded world. */
  bind(world: World): void {
    this.world = world;
    const { scene } = this.stage;
    if (this.ground) scene.remove(this.ground.mesh);
    this.ground = new GroundView(world);
    scene.add(this.ground.mesh);
    this.structures.bind(world);
    this.nodes.bind(world);
    this.characters.bind(world);
    this.effects.bind(world);
    this.cables.reset();
    this.rig.jump(world.player);
  }

  update(dt: number, state: ViewState): void {
    if (this.next?.ready()) this.applyQuality(this.next.quality);
    const { world, rig, stage } = this;
    this.time += dt;
    shared.uTime.value = this.time;
    const { player } = world;
    rig.update(player, state.lead, dt, this.time);
    this.updateCutaway(state.building);
    const structures = this.visible(world.structures.values());
    const nodes = this.visible(world.nodes.values());
    this.atmosphere.update(world, rig.focus, dt);
    this.structures.update(structures, dt, !state.roofs && (state.building || world.roofed(player)));
    this.pits.update(structures);
    this.nodes.update(nodes, rig.focus, RADIUS, dt);
    this.characters.update(rig.focus, RADIUS, dt);
    this.decals.update(world, structures, nodes);
    this.lights.update(world, structures, rig.focus, this.time, dt);
    this.effects.update(structures, stage.height * stage.ratio * 1.85, dt);
    this.cables.update(world);
    const rainfall = world.weather.state === 'rain' ? 1 : 0;
    this.rain.update(world.roofed(player) ? rainfall * 0.12 : rainfall, rig.focus, dt);
    this.updateGrade(dt);
    this.icons.update();
  }

  render(): void {
    if (!this.rehearsed && this.characters.loaded >= 1 && this.icons.pending === 0) this.rehearse();
    this.stage.render();
  }

  /** One frame, never seen, with everything that may appear later. */
  private rehearse(): void {
    this.rehearsed = true;
    const { player } = this.world;
    const wasBuilding = this.ghost.visible;
    this.characters.prepare();
    if (!wasBuilding) this.ghost.show('woodwall', [{ x: Math.floor(player.x), y: Math.floor(player.y), ok: true, rot: 0 }], player, null);
    this.stage.rehearse();
    if (!wasBuilding) this.ghost.hide();
  }

  private visible<T extends Structure | ResourceNode>(all: Iterable<T>): T[] {
    const { focus } = this.rig;
    return [...all].filter((item) => Math.abs(item.x - focus.x) < RADIUS && Math.abs(item.y - focus.z) < RADIUS);
  }

  /** Opens a gap in the walls that would cover the player. */
  private updateCutaway(building: boolean): void {
    const { player } = this.world;
    const { height, ratio } = this.stage;
    const at = this.rig.toScreen(player.x, 0.8, player.y);
    const radius = height * ratio * (building ? 0.34 : 0.17);
    shared.uCut.value.set(at.x * ratio, (height - at.y) * ratio, radius, at.depth);
  }

  private updateGrade(dt: number): void {
    const { player } = this.world;
    const { uniforms } = this.stage.grade;
    const ease = 1 - Math.exp(-dt * 4);
    const low = Math.max(0, 0.35 - player.vitals.health / 100) * 1.4;
    const shaken = player.tier.id === 'broken' ? 1 : Number(player.tier.id === 'shaken') * 0.45;
    uniforms.uTime.value = this.time % 10;
    uniforms.uHurt.value += (Math.max(player.hurt * 0.75, low) - uniforms.uHurt.value) * (1 - Math.exp(-dt * 12));
    uniforms.uShaken.value += (shaken - uniforms.uShaken.value) * ease;
    uniforms.uSleep.value += (Number(player.task?.kind === 'sleep') - uniforms.uSleep.value) * ease;
  }
}
