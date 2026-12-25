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

/** Le caselle si cercano lungo lo sguardo, dalla quota più alta dei modelli a terra. */
const TALLEST = 4;
const STEP = 0.25;
/** Quanto lontano dal cursore si cerca ciò che può coprire un oggetto. */
const AROUND = 5;
/** Altezza di uno zombie di scala 1, in caselle. */
const FOE_HEIGHT = 1.7;

/** Trova ciò che si vede sotto il cursore, non ciò che sta sulla casella a terra dietro. */
export class ScenePicker {
  private readonly ray = new THREE.Raycaster();
  private readonly group = new THREE.Group();
  private readonly material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });

  constructor(private readonly stage: Stage, private readonly rig: CameraRig, private readonly models: ModelLibrary) {}

  /** Prima i tetti, se si vedono; poi gli oggetti, il pavimento e infine il tetto nascosto sopra la casella. */
  pick(world: World, sx: number, sy: number, roofs: boolean): Structure | null {
    const roof = roofs ? this.tileAt(world, 'roof', sx, sy, BUILDING.roofHeight) : null;
    return roof ?? this.pickBody(world, sx, sy) ?? this.tileAt(world, 'floor', sx, sy, 0) ?? this.tileAt(world, 'roof', sx, sy, 0);
  }

  /** La cosa più vicina all'occhio sotto il cursore, ovunque sia: un albero copre il cespuglio dietro di lui. */
  seen(world: World, sx: number, sy: number): ResourceNode | Structure | null {
    this.aim(sx, sy);
    const centre = this.rig.toGround(sx, sy, 1);
    const hits = [...world.nodesNear(centre, AROUND), ...world.structuresNear(centre, AROUND)].map((thing) => ({ thing, distance: this.distanceTo(world, thing) }));
    return hits.filter(({ distance }) => distance < Infinity).sort((a, b) => a.distance - b.distance)[0]?.thing ?? null;
  }

  /** Ciò che si vede o, per le cose sottili come un ramo, ciò che sta sulla casella indicata. */
  thing(world: World, sx: number, sy: number): ResourceNode | Structure | null {
    const seen = this.seen(world, sx, sy);
    if (seen) return seen;
    const { x, y } = this.rig.toGround(sx, sy);
    return world.nodeGrid.get(Math.floor(x), Math.floor(y)) ?? this.tileAt(world, 'body', sx, sy, 0);
  }

  /** Lo zombie sotto il cursore, con un po' di tolleranza: si muovono. */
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
    // Gli oggetti sottili o piatti si prendono anche dalla loro casella.
    return [...candidates].find((s) => this.distanceTo(world, s) < Infinity) ?? at(0);
  }

  /** Distanza dall'occhio al modello vero, o infinito se il cursore non lo tocca. */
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

  /** Il varco aperto attorno al giocatore nasconde la parte alta dei muri davanti a lui: lì il clic passa oltre. */
  private visible({ point, distance }: THREE.Intersection): boolean {
    const { x, y, z: radius, w: depth } = shared.uCut.value;
    if (point.y <= 0.55 || radius <= 1 || depth - distance <= 0.9) return true;
    const { ratio, height } = this.stage;
    const on = this.rig.toScreen(point.x, point.y, point.z);
    return Math.hypot(on.x * ratio - x, (height - on.y) * ratio - y) / radius > 0.78;
  }
}
