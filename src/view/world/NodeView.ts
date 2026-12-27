import * as THREE from 'three';
import { WORLD } from '../../config/balance';
import { Rng } from '../../domain/core/Rng';
import type { ResourceNode } from '../../domain/model/ResourceNode';
import type { World } from '../../domain/World';
import type { ModelLibrary } from '../assets/ModelLibrary';
import { BatchSet } from '../core/InstanceBatch';
import { RustMaterial } from '../core/rustMaterial';
import { nodeModel, nodePose } from './nodePose';

interface Falling { matrix: THREE.Matrix4; id: string; age: number; axis: THREE.Vector3; origin: THREE.Vector3 }
const UP = new THREE.Vector3(0, 1, 0);

/** Trees, wrecks and rubble, plus what is only scenery: grass, stones and the woods beyond the border. */
export class NodeView {
  private readonly batch: BatchSet;
  private readonly detail: BatchSet;
  private readonly decor: { id: string; x: number; z: number; matrix: THREE.Matrix4; tall: boolean; tile: number }[] = [];
  private readonly hits = new Map<number, number>();
  private falling: Falling[] = [];
  private readonly matrix = new THREE.Matrix4();
  private readonly quaternion = new THREE.Quaternion();
  private readonly position = new THREE.Vector3();
  private readonly scale = new THREE.Vector3();
  private readonly tint = new THREE.Color();
  private time = 0;
  private world!: World;

  constructor(scene: THREE.Scene, models: ModelLibrary) {
    this.batch = new BatchSet(scene, new RustMaterial({ cutaway: true }), models.get);
    this.detail = new BatchSet(scene, new RustMaterial(), models.get, { castShadow: false });
  }

  bind(world: World): void {
    this.world = world;
    this.falling = [];
    world.events.on('nodeHit', ({ node }) => this.hits.set(node.id, 1));
    world.events.on('nodeRemoved', ({ node }) => { if (!node.def.pick && !node.def.becomes) this.topple(node); });
    this.scatterDecor(world);
  }

  private scatterDecor(world: World): void {
    const rng = new Rng(99);
    this.decor.length = 0;
    const add = (id: string, x: number, z: number, size: number, tall: boolean): void => {
      const matrix = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(UP, rng.range(0, 6.28)), new THREE.Vector3(size, size, size));
      this.decor.push({ id, x, z, matrix, tall, tile: tall ? -1 : 0 });
    };
    for (let i = 0; i < 15000; i++) {
      const [x, z] = [rng.range(-8, WORLD.size + 8), rng.range(-8, WORLD.size + 8)];
      const ground = world.ground.get(Math.floor(x), Math.floor(z));
      const odds = ground === 'grass' ? 0.95 : 0.16;
      if (ground !== 'asphalt' && ground !== 'concrete' && rng.chance(odds)) add(`d:tuft#${i % 3}`, x, z, rng.range(0.7, 1.5), false);
      else if (i % 9 === 0) add(`d:pebble#${i % 2}`, x, z, rng.range(0.7, 1.6), false);
    }
    for (let i = 0; i < 900; i++) {
      const [x, z] = [rng.range(-18, WORLD.size + 18), rng.range(-18, WORLD.size + 18)];
      const beyond = Math.max(-x, x - WORLD.size, -z, z - WORLD.size);
      if (beyond > 0.5) add(rng.chance(0.6) ? `n:pine#${i % 3}` : `n:tree#${i % 4}`, x, z, rng.range(0.9, 1.5), true);
    }
  }

  update(visible: readonly ResourceNode[], centre: THREE.Vector3, radius: number, dt: number): void {
    this.time += dt;
    this.hits.forEach((v, id) => { if (v <= 0) this.hits.delete(id); else this.hits.set(id, v - dt * 4); });
    this.batch.begin();
    this.detail.begin();
    visible.forEach((node) => this.draw(node));
    this.falling = this.falling.filter((f) => this.drawFalling(f, dt));
    this.drawDecor(centre, radius);
    this.batch.end();
    this.detail.end();
  }

  private drawDecor(centre: THREE.Vector3, radius: number): void {
    const near = radius * 0.86;
    for (const d of this.decor) {
      if (Math.abs(d.x - centre.x) > near || Math.abs(d.z - centre.z) > near) continue;
      if (d.tall) this.batch.push(d.id, d.matrix);
      else if (this.untouched(Math.floor(d.x), Math.floor(d.z))) this.detail.push(d.id, d.matrix);
    }
  }

  /** Grass grows neither under a floor nor where someone has dug. */
  private untouched(x: number, y: number): boolean {
    const { floor, body, nodeGrid } = this.world;
    return !floor.get(x, y) && !body.get(x, y)?.def.dug && !nodeGrid.get(x, y)?.def.becomes;
  }

  private draw(node: ResourceNode): void {
    const hit = Math.max(0, this.hits.get(node.id) ?? 0);
    const { turn, size } = nodePose(node);
    this.quaternion.setFromAxisAngle(UP, turn);
    const wobble = Math.sin(this.time * 55) * hit * 0.045;
    this.matrix.compose(this.position.set(node.x + wobble, 0, node.y), this.quaternion, this.scale.set(size, size * (1 - hit * 0.03), size));
    this.batch.push(nodeModel(node), this.matrix, this.tint.setScalar(node.lootable || !node.def.loot ? 1 : 0.8), 0, 1 - node.hp / node.def.hp, hit * 0.12);
  }

  /** Trees fall over, the rest collapses on itself. */
  private topple(node: ResourceNode): void {
    const tree = node.defId === 'tree' || node.defId === 'pine';
    const matrix = new THREE.Matrix4().makeRotationY(node.rot * (Math.PI / 2) + (tree ? node.id * 1.7 : 0));
    const angle = this.world.player.facing;
    const axis = tree ? new THREE.Vector3(Math.sin(angle), 0, -Math.cos(angle)) : new THREE.Vector3();
    this.falling.push({ matrix, id: nodeModel(node), age: 0, axis, origin: new THREE.Vector3(node.x, 0, node.y) });
  }

  private drawFalling(f: Falling, dt: number): boolean {
    f.age += dt;
    const isTree = f.axis.lengthSq() > 0;
    const life = isTree ? 1.9 : 0.35;
    if (f.age > life) return false;
    const angle = isTree ? Math.min(1.5, f.age * f.age * 1.5) : 0;
    const sink = isTree ? Math.max(0, f.age - 1.2) * 0.9 : 0;
    this.quaternion.setFromAxisAngle(isTree ? f.axis : UP, -angle);
    this.matrix.compose(this.position.copy(f.origin).setY(-sink), this.quaternion, this.scale.set(1, isTree ? 1 : 1 - f.age / life, 1)).multiply(f.matrix);
    this.batch.push(f.id, this.matrix);
    return true;
  }
}
