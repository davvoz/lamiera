import { WHEEL } from '../config/controls';

/** What is needed of a `WheelEvent`: a mouse wheel, two fingers on a touchpad and a pinch all arrive as one. */
export type WheelSample = Pick<WheelEvent, 'deltaX' | 'deltaY' | 'deltaMode' | 'ctrlKey'>;

const limit = (delta: number): number => Math.max(-WHEEL.notch, Math.min(WHEEL.notch, delta));

/** `zoom`: positive moves away, one notch of a mouse is about 100. `scroll`: pixels along a list, whichever way the fingers go. */
export function readWheel({ deltaX, deltaY, deltaMode, ctrlKey }: WheelSample): { zoom: number; scroll: number } {
  const [x, y] = [deltaX * WHEEL.units[deltaMode], deltaY * WHEEL.units[deltaMode]];
  // Browsers report a pinch as a wheel with Ctrl held down, in very small steps.
  if (ctrlKey) return { zoom: limit(y * WHEEL.pinch), scroll: 0 };
  // Fingers never go perfectly straight: only the main direction counts.
  if (Math.abs(x) > Math.abs(y)) return { zoom: 0, scroll: x };
  return { zoom: limit(Math.abs(y) < WHEEL.fine ? y * WHEEL.fineGain : y), scroll: y };
}

/** Safari has its own event for the pinch, with the scale reached since the fingers touched: `ratio` is how much it grew since the last one. */
export const readPinch = (ratio: number): number => limit(-Math.log(ratio) * 100 * WHEEL.pinch);
