import type { Input } from '../../app/Input';
import type { IconForge } from '../../view/IconForge';
import { type Glyph, glyphImage } from './glyphs';
import { paintPlate } from './plate';
import { BODY, C, DISPLAY } from './theme';

export interface TextStyle { size?: number; color?: string; align?: CanvasTextAlign; font?: 'body' | 'display'; weight?: number; alpha?: number; shadow?: boolean; max?: number }
export interface Box { x: number; y: number; w: number; h: number }
/** Height of a line in the title of a tooltip. */
const TIP_TITLE = 26;
const contains = (r: Box, x: number, y: number): boolean => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;

/**
 * Immediate-mode interface on canvas: it is redrawn at every frame and buttons
 * respond at the very instant they are drawn. No HTML elements.
 */
export class Ui {
  readonly ctx: CanvasRenderingContext2D;
  /** Logical size: the reference height is 1080. */
  w = 1920;
  h = 1080;
  scale = 1;
  mouse = { x: 0, y: 0 };
  /** The panels drawn in the last frame and those collected so far in this one. */
  private panels: Box[] = [];
  private collecting: Box[] = [];
  private tip: { lines: string[]; title: string } | null = null;
  private readonly plates = new Map<string, HTMLCanvasElement>();
  private clip: Box | null = null;
  /** The controls that can be pressed in this frame, by name: the guide for new players points at them. */
  readonly marks = new Map<string, Box>();
  /** While it is on, what is drawn does not respond to the mouse. */
  inert = false;
  onPress: () => void = () => undefined;

  constructor(private readonly canvas: HTMLCanvasElement, readonly input: Input, readonly icons: IconForge) { this.ctx = canvas.getContext('2d')!; }

  resize(width: number, height: number, ratio: number): void {
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.scale = Math.max(0.62, Math.min(height / 1080, width / 1500));
    this.w = width / this.scale;
    this.h = height / this.scale;
    this.ratio = ratio;
    this.plates.clear();
  }
  private ratio = 1;

  begin(): void {
    const { ctx } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.scale * this.ratio, 0, 0, this.scale * this.ratio, 0, 0);
    this.mouse = { x: this.input.mouse.x / this.scale, y: this.input.mouse.y / this.scale };
    this.collecting = [];
    this.marks.clear();
    this.tip = null;
  }
  end(): void {
    if (this.tip) this.drawTip(this.tip.title, this.tip.lines);
    this.panels = this.collecting;
  }

  /** Is the pointer, where it is now, over a panel? With the previous frame's position, a fast click would land on the world. */
  get covered(): boolean {
    return this.panelAt(this.input.mouse.x / this.scale, this.input.mouse.y / this.scale);
  }
  panelAt(x: number, y: number): boolean { return this.panels.some((panel) => contains(panel, x, y)); }

  /** Gives a name to a control, unless it is covered or out of view. */
  mark(name: string, b: Box): void {
    const seen = this.clip === null || contains(this.clip, b.x + b.w / 2, b.y + b.h / 2);
    if (!this.inert && seen) this.marks.set(name, b);
  }

  over(b: Box): boolean {
    const { x, y } = this.mouse;
    return !this.inert && contains(b, x, y) && (this.clip === null || contains(this.clip, x, y));
  }
  /** Marks an area that stops clicks meant for the world. Whatever is clipped is already inside a panel. */
  block(b: Box): void { if (this.clip === null) this.collecting.push(b); }
  clicked(b: Box): boolean {
    const hit = this.input.mouse.clicked && this.over(b);
    if (hit) this.onPress();
    return hit;
  }
  /** True for as long as a click started on the box lasts. */
  held(b: Box): boolean {
    const { down, clicked, pressX, pressY } = this.input.mouse;
    return (down || clicked) && this.over(b) && contains(b, pressX / this.scale, pressY / this.scale);
  }
  rightClicked(b: Box): boolean { return this.input.mouse.right && this.over(b); }

  text(value: string, x: number, y: number, style: TextStyle = {}): number {
    const { ctx } = this;
    const { size = 20, color = C.cream, align = 'left', font = 'body', weight = 500, alpha = 1, shadow = false, max } = style;
    ctx.font = font === 'display' ? `${size}px ${DISPLAY}` : `${weight} ${size}px ${BODY}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = alpha;
    if (shadow) { ctx.fillStyle = 'rgba(10,6,4,0.85)'; ctx.fillText(value, x + 1.5, y + 2, max); ctx.fillText(value, x - 1, y + 1, max); }
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, max);
    ctx.globalAlpha = 1;
    return ctx.measureText(value).width;
  }

  /** Text over several lines; returns the height it takes up. */
  paragraph(value: string, x: number, y: number, width: number, style: TextStyle = {}): number {
    const lines = this.wrap(value, width, style);
    const step = (style.size ?? 20) * 1.28;
    lines.forEach((line, i) => this.text(line, x, y + i * step, style));
    return lines.length * step;
  }
  /** A short name around `y`: on two lines, rather than squeezed, if one is not enough. */
  caption(value: string, x: number, y: number, width: number, style: TextStyle = {}): void {
    const lines = this.wrap(value, width, style);
    const step = (style.size ?? 20) * 1.05;
    lines.forEach((line, i) => this.text(line, x, y + (i - (lines.length - 1) / 2) * step, { ...style, align: 'center', max: width }));
  }
  private wrap(value: string, width: number, style: TextStyle): string[] {
    this.ctx.font = `${style.weight ?? 500} ${style.size ?? 20}px ${BODY}`;
    const lines: string[] = [];
    let line = '';
    for (const word of value.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (this.ctx.measureText(next).width > width && line) { lines.push(line); line = word; } else line = next;
    }
    return [...lines, line];
  }

  rect(b: Box, color: string, radius = 0, alpha = 1): void {
    const { ctx } = this;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    if (radius > 0) { ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, radius); ctx.fill(); } else ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.globalAlpha = 1;
  }
  stroke(b: Box, color: string, width = 2, radius = 3): void {
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, radius);
    ctx.stroke();
  }

  /** Rusty metal plate, with rivets. Stops clicks. */
  plate(b: Box, blocking = true): void {
    const key = `${Math.round(b.w)}x${Math.round(b.h)}`;
    let image = this.plates.get(key);
    if (!image) { image = paintPlate(Math.round(b.w), Math.round(b.h), this.scale * this.ratio); this.plates.set(key, image); }
    this.ctx.drawImage(image, b.x - 12, b.y - 12, Math.round(b.w) + 24, Math.round(b.h) + 24);
    if (blocking) this.block(b);
  }

  glyph(id: Glyph, x: number, y: number, size: number, color: string = C.cream, alpha = 1): void {
    this.ctx.globalAlpha = alpha;
    this.ctx.drawImage(glyphImage(id, color), x - size / 2, y - size / 2, size, size);
    this.ctx.globalAlpha = 1;
  }
  /** Icon of the 3D model, centered. */
  icon(id: string, x: number, y: number, size: number, alpha = 1): void {
    const image = this.icons.get(id);
    if (!image) return;
    this.ctx.globalAlpha = alpha;
    this.ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
    this.ctx.globalAlpha = 1;
  }

  bar(b: Box, share: number, color: string, ghost = share): void {
    this.rect(b, '#120d0a', 2);
    if (ghost > share) this.rect({ ...b, w: b.w * ghost }, C.cream, 2, 0.25);
    this.rect({ x: b.x + 1.5, y: b.y + 1.5, w: Math.max(0, (b.w - 3) * Math.min(1, share)), h: b.h - 3 }, color, 1);
    this.rect({ x: b.x + 1.5, y: b.y + 1.5, w: Math.max(0, (b.w - 3) * Math.min(1, share)), h: (b.h - 3) * 0.4 }, '#ffffff', 1, 0.16);
  }

  /** Button; true in the frame of the click. */
  button(b: Box, label: string, options: { enabled?: boolean; active?: boolean; size?: number; color?: string } = {}): boolean {
    const { enabled = true, active = false, size = 22, color = C.rust } = options;
    const hot = enabled && this.over(b);
    this.block(b);
    this.rect(b, '#0f0b08', 4);
    const face = { x: b.x + 2, y: b.y + 2, w: b.w - 4, h: b.h - 5 };
    const idle = active ? C.amber : color;
    this.rect(face, enabled ? idle : C.plateLight, 3, hot ? 1 : 0.88);
    this.rect({ ...face, h: 2 }, '#ffffff', 1, 0.25);
    this.text(label, b.x + b.w / 2, b.y + b.h / 2, { align: 'center', size, font: 'display', color: active ? C.night : C.cream, alpha: enabled ? 1 : 0.45, max: b.w - 14 });
    return enabled && this.clicked(b);
  }

  /** Selectable box with a recessed background. */
  cell(b: Box, options: { active?: boolean; enabled?: boolean } = {}): boolean {
    const hot = this.over(b);
    this.rect(b, '#120d0a', 4, 0.75);
    if (hot) this.rect(b, C.amber, 4, 0.13);
    let border: string = hot ? C.muted : '#4a3b2e';
    if (options.active) border = C.amber;
    this.stroke(b, border, options.active ? 3 : 1.5, 4);
    if (options.enabled === false) this.rect(b, '#120d0a', 4, 0.35);
    return this.clicked(b);
  }

  within(b: Box, draw: () => void): void {
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.rect(b.x, b.y, b.w, b.h);
    this.ctx.clip();
    this.clip = b;
    draw();
    this.clip = null;
    this.ctx.restore();
  }

  tooltip(title: string, lines: string[] = []): void { this.tip = { title, lines }; }
  private drawTip(title: string, lines: string[]): void {
    const width = 330;
    const heading: TextStyle = { size: 21, weight: 700, color: C.amber };
    // The name of a weapon made of many parts takes two lines.
    const titles = this.wrap(title, width - 32, heading);
    const wrapped = lines.flatMap((line) => this.wrap(line, width - 32, { size: 18 }));
    const top = 26 + titles.length * TIP_TITLE;
    const height = top - 2 + wrapped.length * 24;
    const x = Math.min(this.mouse.x + 22, this.w - width - 12);
    const y = Math.min(Math.max(12, this.mouse.y - height - 12), this.h - height - 12);
    this.plate({ x, y, w: width, h: height }, false);
    titles.forEach((line, i) => this.text(line, x + 16, y + 26 + i * TIP_TITLE, heading));
    wrapped.forEach((line, i) => this.text(line, x + 16, y + top + 2 + i * 24, { size: 18, color: C.cream }));
  }
}
