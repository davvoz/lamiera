import type { ResourceNode } from '../../domain/model/ResourceNode';
import { nodeVariants } from '../assets/ModelLibrary';

const WILD: ReadonlySet<string> = new Set(['tree', 'pine', 'stump', 'shrub', 'branches', 'rubble', 'scrapheap', 'trash', 'tires']);

export function nodeModel(node: ResourceNode): string { return `n:${node.defId}#${node.id % nodeVariants(node.defId)}`; }

/** How an object of the world stands: natural ones have a direction and size of their own. */
export function nodePose(node: ResourceNode): { turn: number; size: number } {
  const wild = WILD.has(node.defId);
  return { turn: node.rot * (Math.PI / 2) + (wild ? node.id * 1.7 : 0), size: wild ? 0.88 + ((node.id * 37) % 25) / 100 : 1 };
}
