import { Rng } from '../../domain/core/Rng';
import { shared } from '../../view/core/uniforms';

let grime: HTMLCanvasElement | null = null;

/** Rust and scratches from the same grime texture as the 3D world. */
function grimeTile(): HTMLCanvasElement {
  if (grime) return grime;
  const { data, width, height } = shared.uGrunge.value.image as { data: Uint8Array; width: number; height: number };
  grime = document.createElement('canvas');
  grime.width = width;
  grime.height = height;
  const context = grime.getContext('2d')!;
  const image = context.createImageData(width, height);
  for (let i = 0; i < data.length; i += 4) {
    const rust = Math.max(0, data[i] / 255 - 0.56) * 2.2;
    const grain = data[i + 1] / 255;
    image.data.set([56 + rust * 62 * grain, 42 + rust * 16 * grain, 32, (0.1 + grain * 0.16 + rust * 0.4) * 255], i);
  }
  context.putImageData(image, 0, 0);
  return grime;
}

export function paintPlate(w: number, h: number, density: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((w + 24) * density);
  canvas.height = Math.ceil((h + 24) * density);
  const c = canvas.getContext('2d')!;
  const rng = new Rng(w * 31 + h);
  c.scale(density, density);
  c.translate(12, 12);
  const outline = new Path2D();
  const cut = Math.min(12, h * 0.2);
  [
    [cut, 0],
    [w - cut, 0],
    [w, cut],
    [w, h - cut],
    [w - cut, h],
    [cut, h],
    [0, h - cut],
    [0, cut],
  ].forEach(([x, y]) => outline.lineTo(x, y));
  outline.closePath();
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.65)';
  c.shadowBlur = 11 * density;
  c.shadowOffsetY = 3 * density;
  c.fillStyle = '#241d17';
  c.fill(outline);
  c.restore();
  c.save();
  c.clip(outline);
  const shade = c.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, '#372d24');
  shade.addColorStop(1, '#201914');
  c.fillStyle = shade;
  c.fillRect(0, 0, w, h);
  c.translate(-rng.range(0, 200), -rng.range(0, 200));
  c.fillStyle = c.createPattern(grimeTile(), 'repeat')!;
  c.fillRect(0, 0, w + 200, h + 200);
  c.restore();
  c.lineWidth = 3;
  c.strokeStyle = '#0e0a07';
  c.stroke(outline);
  c.save();
  c.translate(2.5, 2.5);
  c.scale((w - 5) / w, (h - 5) / h);
  c.lineWidth = 1.3;
  c.strokeStyle = 'rgba(214,166,112,0.38)';
  c.stroke(outline);
  c.restore();
  if (h > 60) for (const x of [15, w - 15]) for (const y of [15, h - 15]) rivet(c, x, y);
  return canvas;
}

function rivet(c: CanvasRenderingContext2D, x: number, y: number): void {
  c.fillStyle = 'rgba(0,0,0,0.6)';
  c.beginPath();
  c.arc(x + 0.6, y + 1.2, 4.2, 0, 6.3);
  c.fill();
  const shine = c.createRadialGradient(x - 1.2, y - 1.4, 0.4, x, y, 4);
  shine.addColorStop(0, '#b89a78');
  shine.addColorStop(1, '#4b3a2b');
  c.fillStyle = shine;
  c.beginPath();
  c.arc(x, y, 3.5, 0, 6.3);
  c.fill();
}
