import { C } from './theme';
import type { Box, Ui } from './Ui';

const ARROW = { w: 40, gap: 8 } as const;
/** `reach`: height that can be grabbed, more than what is seen. */
const TRACK = { h: 9, gap: 3, reach: 20 } as const;
const GLIDE = 14;

/**
 * A row longer than its place. It moves with the wheel or two fingers and, for those who have neither at hand,
 * with an arrow at each end and a bar to drag: everything can be reached by clicking alone.
 */
export class Shelf {
  offset = 0;
  private goal = 0;
  /** Where on the bar it was grabbed, from its left end; null if it is not. */
  private grip: number | null = null;

  reset(): void { Object.assign(this, { offset: 0, goal: 0, grip: null }); }

  /** `length`: of the whole row; `step`: of one item. `paint` draws the items, already clipped, inside the place it is given. */
  draw(ui: Ui, area: Box, { length, step }: { length: number; step: number }, dt: number, paint: (view: Box) => void): void {
    const fits = length <= area.w;
    const margin = fits ? 0 : ARROW.w + ARROW.gap;
    const view = { ...area, x: area.x + margin, w: area.w - margin * 2 };
    const overflow = Math.max(0, length - view.w);
    if (!fits) {
      if (ui.over(area)) this.jump(this.goal + ui.input.mouse.scroll * 0.9);
      const page = Math.max(1, Math.floor(view.w / step)) * step;
      if (this.arrow(ui, { ...area, w: ARROW.w }, 'previous', this.goal > 0)) this.goal -= page;
      if (this.arrow(ui, { ...area, x: area.x + area.w - ARROW.w, w: ARROW.w }, 'next', this.goal < overflow)) this.goal += page;
      this.drag(ui, view, length);
    }
    this.goal = Math.min(overflow, Math.max(0, this.goal));
    this.offset = Math.min(overflow, this.offset + (this.goal - this.offset) * Math.min(1, dt * GLIDE));
    ui.within(view, () => paint({ ...view, x: view.x - this.offset }));
  }

  /** Follows the fingers without delay. */
  private jump(to: number): void {
    if (to === this.goal) return;
    this.goal = to;
    this.offset = Math.max(0, to);
  }

  private arrow(ui: Ui, box: Box, glyph: 'previous' | 'next', enabled: boolean): boolean {
    const button = { ...box, y: box.y + 2, h: 140 };
    if (enabled) ui.mark(`shelf:${glyph}`, button);
    const pressed = ui.button(button, '', { enabled, color: C.plateLight });
    ui.glyph(glyph, button.x + button.w / 2, button.y + button.h / 2, 30, C.cream, enabled ? 1 : 0.25);
    return pressed;
  }

  private drag(ui: Ui, view: Box, length: number): void {
    const track = { x: view.x, y: view.y + view.h - TRACK.h + TRACK.gap, w: view.w, h: TRACK.h };
    const thumb = { ...track, x: track.x + (this.offset / length) * track.w, w: (view.w / length) * track.w };
    const { x } = ui.mouse;
    const hand = { ...track, y: track.y - (TRACK.reach - TRACK.h) / 2, h: TRACK.reach };
    if (ui.clicked(hand)) this.grip = x >= thumb.x && x <= thumb.x + thumb.w ? x - thumb.x : thumb.w / 2;
    else if (!ui.input.mouse.down) this.grip = null;
    if (this.grip !== null) this.jump(Math.min(length - view.w, Math.max(0, ((x - this.grip - track.x) / track.w) * length)));
    ui.mark('shelf:bar', thumb);
    ui.rect(track, C.night, 4);
    ui.rect(thumb, this.grip !== null || ui.over(hand) ? C.amber : C.muted, 4);
  }
}
