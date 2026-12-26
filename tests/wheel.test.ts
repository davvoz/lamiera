import { describe, expect, it } from 'vitest';
import { readPinch, readWheel } from '../src/app/wheel';
import { WHEEL } from '../src/config/controls';

const wheel = (sample: Partial<Parameters<typeof readWheel>[0]>): ReturnType<typeof readWheel> => readWheel({ deltaX: 0, deltaY: 0, deltaMode: 0, ctrlKey: false, ...sample });

describe('wheel and touchpad', () => {
  it('counts one notch of a mouse as it is, in pixels or in lines', () => {
    expect(wheel({ deltaY: 100 })).toEqual({ zoom: 100, scroll: 100 });
    expect(wheel({ deltaY: -3, deltaMode: 1 }).zoom).toBeCloseTo(-99);
  });
  it('slows down the small steps of two fingers', () => {
    expect(wheel({ deltaY: 10 }).zoom).toBeCloseTo(6);
    expect(wheel({ deltaY: 10 }).scroll).toBe(10);
  });
  it('scrolls sideways without zooming', () => {
    expect(wheel({ deltaX: 30, deltaY: 4 })).toEqual({ zoom: 0, scroll: 30 });
  });
  it('grows the map as much as the fingers spread', () => {
    // Chrome sends -100 · ln(scale), split into small steps.
    const steps = 20;
    const total = Array.from({ length: steps }, () => wheel({ deltaY: (-100 * Math.log(1.5)) / steps, ctrlKey: true }).zoom).reduce((a, b) => a + b, 0);
    expect(Math.exp(-total * WHEEL.zoomPerPixel)).toBeCloseTo(1.5, 1);
    expect(readPinch(1.02)).toBeCloseTo(wheel({ deltaY: -100 * Math.log(1.02), ctrlKey: true }).zoom);
  });
  it('never jumps, not even with Ctrl and a real wheel', () => {
    expect(wheel({ deltaY: 100, ctrlKey: true })).toEqual({ zoom: WHEEL.notch, scroll: 0 });
    expect(wheel({ deltaY: -2000 }).zoom).toBe(-WHEEL.notch);
  });
});
