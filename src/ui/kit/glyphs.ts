type Draw = (c: CanvasRenderingContext2D) => void;
const poly = (c: CanvasRenderingContext2D, points: number[]): void => {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fill();
};
const disc = (c: CanvasRenderingContext2D, x: number, y: number, r: number): void => {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
};

/** Clockwise arrow. */
const turnArrow: Draw = (c) => {
  c.lineWidth = 2.6;
  c.beginPath();
  c.arc(0, 0, 6.4, -0.5, 4.4);
  c.stroke();
  c.beginPath();
  c.moveTo(-2.6, -10.4);
  c.lineTo(3.8, -6.4);
  c.lineTo(-2.4, -2.2);
  c.fill();
};

/** Vector symbols in a box from -10 to 10. */
export const GLYPHS = {
  pause: (c) => { for (const x of [-7, 2]) c.fillRect(x, -8, 5, 16); },
  health: (c) => {
    c.beginPath();
    c.moveTo(0, 8);
    c.bezierCurveTo(-13, -1, -8, -10, 0, -3.5);
    c.bezierCurveTo(8, -10, 13, -1, 0, 8);
    c.fill();
  },
  hunger: (c) => {
    for (const x of [-7, -4.6, -2.2]) c.fillRect(x, -9, 1.4, 6.5);
    c.fillRect(-7, -3.4, 6.2, 2);
    c.fillRect(-4.8, -2, 1.9, 11);
    c.beginPath();
    c.moveTo(3, -9);
    c.quadraticCurveTo(8.5, -6, 6.5, 1.5);
    c.lineTo(5, 1.5);
    c.lineTo(5, 9);
    c.lineTo(3, 9);
    c.fill();
  },
  thirst: (c) => {
    c.beginPath();
    c.moveTo(0, -9.5);
    c.bezierCurveTo(2, -4, 7, -1, 7, 3);
    c.arc(0, 3, 7, 0, Math.PI);
    c.bezierCurveTo(-7, -1, -2, -4, 0, -9.5);
    c.fill();
  },
  energy: (c) => {
    poly(c, [2.5, -10, -6.5, 1.5, -0.8, 1.5, -2.5, 10, 6.5, -2.5, 0.8, -2.5]);
  },
  morale: (c) => {
    c.lineWidth = 1.9;
    c.beginPath();
    c.arc(0, 0, 8.4, 0, 6.3);
    c.stroke();
    disc(c, -3.1, -2.3, 1.4);
    disc(c, 3.1, -2.3, 1.4);
    c.beginPath();
    c.arc(0, 0.6, 4.4, 0.25, Math.PI - 0.25);
    c.stroke();
  },
  noise: (c) => {
    poly(c, [-8, -3, -4.5, -3, 0, -7.5, 0, 7.5, -4.5, 3, -8, 3]);
    c.lineWidth = 1.8;
    for (const r of [4.5, 8]) {
      c.beginPath();
      c.arc(0.5, 0, r, -0.85, 0.85);
      c.stroke();
    }
  },
  power: (c) => {
    poly(c, [-5, -4, 5, -4, 5, 1, 2, 5, -2, 5, -5, 1]);
    c.fillRect(-3.6, -9, 1.9, 5);
    c.fillRect(1.7, -9, 1.9, 5);
    c.fillRect(-0.9, 5, 1.8, 5);
  },
  home: (c) => {
    poly(c, [0, -9, 9.5, -0.5, 7, -0.5, 7, 8, 2, 8, 2, 2.5, -2, 2.5, -2, 8, -7, 8, -7, -0.5, -9.5, -0.5]);
  },
  hammer: (c) => {
    c.save();
    c.rotate(0.7);
    c.fillRect(-1.3, -5, 2.6, 14.5);
    c.fillRect(-6.5, -9.5, 12, 5);
    c.restore();
  },
  gear: (c) => {
    for (let i = 0; i < 8; i++) {
      c.save();
      c.rotate((i * Math.PI) / 4);
      c.fillRect(-1.7, -9.5, 3.4, 5);
      c.restore();
    }
    c.beginPath();
    c.arc(0, 0, 6.6, 0, 6.3);
    c.arc(0, 0, 2.6, 6.3, 0, true);
    c.fill('evenodd');
  },
  bag: (c) => {
    c.beginPath();
    c.roundRect(-7, -5, 14, 14, 3);
    c.fill();
    c.lineWidth = 1.9;
    c.beginPath();
    c.arc(0, -5, 3.8, Math.PI, 0);
    c.stroke();
    c.save();
    c.globalCompositeOperation = 'destination-out';
    c.fillRect(-4.2, 1, 8.4, 1.6);
    c.restore();
  },
  check: (c) => {
    c.lineWidth = 3.6;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-7.5, 0.5);
    c.lineTo(-2.2, 6);
    c.lineTo(7.8, -6);
    c.stroke();
  },
  tree: (c) => {
    c.fillRect(-1.4, 4, 2.8, 5.5);
    for (const [y, w] of [[-9.5, 4.5], [-5, 6.2], [-0.5, 7.8]]) poly(c, [0, y, w, y + 6.4, -w, y + 6.4]);
  },
  gift: (c) => {
    c.fillRect(-9, -4, 18, 4);
    c.fillRect(-7.8, 1.2, 15.6, 8);
    c.lineWidth = 1.9;
    for (const side of [-1, 1]) {
      c.beginPath();
      c.ellipse(side * 3.4, -6.4, 3.2, 1.9, side * 0.5, 0, 6.3);
      c.stroke();
    }
    c.save();
    c.globalCompositeOperation = 'destination-out';
    c.fillRect(-1.2, -4, 2.4, 13.2);
    c.restore();
  },
  flag: (c) => {
    c.fillRect(-6, -9.5, 2.2, 19);
    poly(c, [-3.8, -9, 8, -4.6, -3.8, 0.6]);
  },
  previous: (c) => poly(c, [5, -9.5, 5, 9.5, -6, 0]),
  next: (c) => poly(c, [-5, -9.5, -5, 9.5, 6, 0]),
  rotate: turnArrow,
  rotateBack: (c) => { c.scale(-1, 1); turnArrow(c); },
  relocate: (c) => {
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-6.5, 0);
    c.lineTo(6.5, 0);
    c.moveTo(0, -6.5);
    c.lineTo(0, 6.5);
    c.stroke();
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.beginPath();
      c.moveTo(10.5, 0);
      c.lineTo(5.8, -3.6);
      c.lineTo(5.8, 3.6);
      c.fill();
    }
  },
  demolish: (c) => {
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-7, -7);
    c.lineTo(7, 7);
    c.moveTo(7, -7);
    c.lineTo(-7, 7);
    c.stroke();
  },
  sun: (c) => {
    disc(c, 0, 0, 5);
    c.lineWidth = 1.7;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      c.beginPath();
      c.moveTo(Math.cos(a) * 6.8, Math.sin(a) * 6.8);
      c.lineTo(Math.cos(a) * 9.5, Math.sin(a) * 9.5);
      c.stroke();
    }
  },
  moon: (c) => {
    c.beginPath();
    c.arc(0, 0, 8, 0.9, 5.4);
    c.arc(3.8, -1.6, 6.2, 5, 1.35, true);
    c.fill();
  },
  rain: (c) => {
    disc(c, -3.4, -3, 4);
    disc(c, 2.4, -4, 5);
    c.fillRect(-6, -3.4, 12.5, 4.2);
    c.lineWidth = 1.6;
    for (const x of [-4, 0, 4]) {
      c.beginPath();
      c.moveTo(x + 1, 3);
      c.lineTo(x - 1.2, 8.5);
      c.stroke();
    }
  },
  fog: (c) => {
    for (const [x, y, w] of [
      [-8, -6, 13],
      [-5, -2, 13],
      [-8, 2, 15],
      [-6, 6, 10],
    ]) {
      c.beginPath();
      c.roundRect(x, y, w, 2, 1);
      c.fill();
    }
  },
  skull: (c) => {
    c.beginPath();
    c.arc(0, -2.2, 7.4, 0, 6.3);
    c.fill();
    c.fillRect(-4.2, 2.5, 8.4, 6);
    c.save();
    c.globalCompositeOperation = 'destination-out';
    disc(c, -3, -2, 2.1);
    disc(c, 3, -2, 2.1);
    for (const x of [-1.9, 1]) c.fillRect(x, 5, 0.9, 4);
    c.restore();
  },
} satisfies Record<string, Draw>;
export type Glyph = keyof typeof GLYPHS;

const cache = new Map<string, HTMLCanvasElement>();
/** Colored symbol ready to paste: the carved parts do not punch through what is behind. */
export function glyphImage(id: Glyph, color: string): HTMLCanvasElement {
  const key = id + color;
  const known = cache.get(key);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = 72;
  canvas.height = 72;
  const c = canvas.getContext('2d')!;
  c.translate(36, 36);
  c.scale(3.3, 3.3);
  c.fillStyle = color;
  c.strokeStyle = color;
  c.lineCap = 'round';
  GLYPHS[id](c);
  cache.set(key, canvas);
  return canvas;
}
