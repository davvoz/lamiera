import { PARTS } from '../config/gear';
import { ITEMS } from '../config/items';
import { STRUCTURES } from '../config/structures';
import { hasItemModel, hasPartModel } from './assets/ModelLibrary';

/** The icons known in advance. Those of assembled tools are too many combinations: they are made when one shows up. */
export function catalogueIcons(): string[] {
  const buildable = Object.keys(STRUCTURES).filter((id) => !STRUCTURES[id].hidden);
  return [
    ...Object.keys(ITEMS).filter(hasItemModel).map((id) => `i:${id}`),
    ...buildable.map((id) => `s:${id}`),
    ...Object.keys(PARTS).filter(hasPartModel).map((id) => `p:${id}`),
  ];
}
