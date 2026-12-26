import * as THREE from 'three';
import { BUILDING } from '../../config/balance';
import { ORDER_CLICK } from '../../config/controls';
import type { Layer } from '../../config/types';
import { ResourceNode } from '../../domain/model/ResourceNode';
import { distToSegment, type Point } from '../../domain/core/math';
import type { Structure } from '../../domain/model/Structure';
import type { Zombie } from '../../domain/model/Zombie';
import type { World } from '../../domain/World';
import type { ModelLibrary } from '../assets/ModelLibrary';
import type { CameraRig } from '../core/CameraRig';
import { shared } from '../core/uniforms';
import type { Stage } from '../core/Stage';
import { nodeModel, nodePose } from './nodePose';
import { placedParts } from './structureParts';

/** Tiles are searched along the line of sight, from the greatest height of the models down to the ground. */
const TALLEST = 4;
const STEP = 0.25;
/** How far from the cursor to look for something that may cover an object. */
const AROUND = 5;
/** Height of a zombie of scale 1, in tiles. */
const FOE_HEIGHT = 1.7;

/** Finds what is seen under the cursor, not what stands on the ground tile behind it. */
export class ScenePicker {
  private readonly ray = new THREE.Raycaster();
  private readonly group = new THREE.Group();
  private readonly material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });

  constructor(private readonly stage: Stage, private readonly rig: CameraRig, private readonly models: ModelLibrary) {}

  /** Roofs first, if they are visible; then objects, the floor and finally the hidden roof above the tile. */
  pick(world: World, sx: number, sy: number, roofs: boolean): Structure | null {
    const roof = roofs ? this.tileAt(world, 'roof', sx, sy, BUILDING.roofHeight) : null;
    return roof ?? this.pickBody(world, sx, sy) ?? this.tileAt(world, 'floor', sx, sy, 0) ?? this.tileAt(world, 'roof', sx, sy, 0);
  }

  /** The thing nearest to the eye under the cursor, wherever it is: a tree covers the bush behind it. */
  seen(world: World, sx: number, sy: number): ResourceNode | Structure | null {
    this.aim(sx, sy);
    const centre = this.rig.toGround(sx, sy, 1);
    const hits = [...world.nodesNear(centre, AROUND), ...world.structuresNear(centre, AROUND)].map((thing) => ({ thing, distance: this.distanceTo(world, thing) }));
    return hits.filter(({ distance }) => distance < Infinity).sort((a, b) => a.distance - b.distance)[0]?.thing ?? null;
  }

  /** What is seen or, for thin things such as a branch, what stands on the tile pointed at. */
  thing(world: World, sx: number, sy: number): ResourceNode | Structure | null {
    const seen = this.seen(world, sx, sy);
    if (seen) return seen;
    const { x, y } = this.rig.toGround(sx, sy);
    return world.nodeGrid.get(Math.floor(x), Math.floor(y)) ?? this.tileAt(world, 'body', sx, sy, 0);
  }

  /** The zombie under the cursor, with a little tolerance: they move. */
  foe(world: World, sx: number, sy: number): Zombie | null {
    const cursor = { x: sx, y: sy };
    let best: Zombie | null = null;
    let nearest = Infinity;
    world.zombiesNear(this.rig.toGround(sx, sy), AROUND).forEach((z) => {
      const [feet, head]: Point[] = [this.rig.toScreen(z.x, 0, z.y), this.rig.toScreen(z.x, FOE_HEIGHT * z.def.scale, z.y)];
      const width = Math.abs(feet.y - head.y) * 0.25 + ORDER_CLICK.foeMargin;
      const miss = distToSegment(cursor, feet, head);
      if (miss < width && miss < nearest) { nearest = miss; best = z; }
    });
    return best;
  }

  private aim(sx: number, sy: number): void {
    const { width, height, camera } = this.stage;
    this.ray.setFromCamera(new THREE.Vector2((sx / width) * 2 - 1, 1 - (sy / height) * 2), camera);
  }

  private tileAt(world: World, layer: Layer, sx: number, sy: number, height: number): Structure | null {
    const p = this.rig.toGround(sx, sy, height);
    return world.layer(layer).get(Math.floor(p.x), Math.floor(p.y));
  }

  private pickBody(world: World, sx: number, sy: number): Structure | null {
    const at = (height: number): Structure | null => this.tileAt(world, 'body', sx, sy, height);
    this.aim(sx, sy);
    const candidates = new Set<Structure>();
    for (let h = TALLEST; h >= 0; h -= STEP) {
      const s = at(h);
      if (s) candidates.add(s);
    }
    // Thin or flat objects can also be picked from their tile.
    return [...candidates].find((s) => this.distanceTo(world, s) < Infinity) ?? at(0);
  }

  /** Distance from the eye to the real model, or infinity if the cursor does not touch it. */
  private distanceTo(world: World, thing: ResourceNode | Structure): number {
    const { parts, turn, size } = thing instanceof ResourceNode ? { ...nodePose(thing), parts: [{ id: nodeModel(thing), x: 0, y: 0, turn: 0 }] } : { ...placedParts(world, thing), size: 1 };
    this.group.position.set(thing.x, 0, thing.y);
    this.group.rotation.y = turn;
    this.group.scale.setScalar(size);
    this.group.clear();
    parts.forEach((part) => {
      const mesh = new THREE.Mesh(this.models.get(part.id), this.material);
      mesh.position.set(part.x, part.y, 0);
      mesh.rotation.y = part.turn;
      this.group.add(mesh);
    });
    this.group.updateMatrixWorld(true);
    return this.ray.intersectObject(this.group, true).find((hit) => this.visible(hit))?.distance ?? Infinity;
  }

  /** The gap opened around the player hides the upper part of the walls in front of them: there the click passes through. */
  private visible({ point, distance }: THREE.Intersection): boolean {
    const { x, y, z: radius, w: depth } = shared.uCut.value;
    if (point.y <= 0.55 || radius <= 1 || depth - distance <= 0.9) return true;
    const { ratio, height } = this.stage;
    const on = this.rig.toScreen(point.x, point.y, point.z);
    return Math.hypot(on.x * ratio - x, (height - on.y) * ratio - y) / radius > 0.78;
  }
}
