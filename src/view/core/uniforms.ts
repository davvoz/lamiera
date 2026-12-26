import * as THREE from 'three';
import { createGrunge } from './grunge';

/** Values shared by all shaders: updating one updates it everywhere. */
export const shared = {
  uGrunge: { value: createGrunge() as THREE.Texture },
  uTime: { value: 0 },
  uWind: { value: 0.6 },
  uWet: { value: 0 },
  /** Sky light on the outlines of the characters: at night it lifts them from the dark, by day it is barely noticeable. */
  uRim: { value: 0.15 },
  /** xy: player on the screen in pixels, z: radius of the cut, w: distance from the camera. */
  uCut: { value: new THREE.Vector4(0, 0, 0, 0) },
};
