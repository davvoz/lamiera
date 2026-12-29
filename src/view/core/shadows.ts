import type { DirectionalLight, SpotLight } from 'three';

/** Side of a light's shadow map in texels; 0 turns the shadow off. */
export function resizeShadow(light: DirectionalLight | SpotLight, size: number): void {
  light.castShadow = size > 0;
  const { shadow } = light;
  if (size > 0) shadow.mapSize.set(size, size);
  // The renderer creates it again, with the new size, at the next frame that needs it.
  shadow.map?.dispose();
  shadow.map = null;
}
