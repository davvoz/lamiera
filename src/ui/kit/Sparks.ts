import type { Ui } from './Ui';

interface Spark { x: number; y: number; vx: number; vy: number; age: number; readonly life: number; readonly color: string; readonly size: number }

const GRAVITY = 620;

/** Festive sparks on the interface. */
export class Sparks {
  private sparks: Spark[] = [];

  burst(x: number, y: number, colors: readonly string[], count = 26, power = 420): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = power * (0.25 + Math.random() * 0.75);
      this.sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - power * 0.45, age: 0, life: 0.6 + Math.random() * 0.6, color: colors[i % colors.length], size: 3 + Math.random() * 5 });
    }
  }

  draw({ ctx }: Ui, dt: number): void {
    if (this.sparks.length === 0) return;
    this.sparks.forEach((s) => { s.age += dt; s.vy += GRAVITY * dt; s.x += s.vx * dt; s.y += s.vy * dt; });
    this.sparks = this.sparks.filter((s) => s.age < s.life);
    this.sparks.forEach((s) => {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1 - s.age / s.life) * 2);
      ctx.fillStyle = s.color;
      ctx.translate(s.x, s.y);
      ctx.rotate(s.age * 9 + s.size);
      ctx.fillRect(-s.size / 2, -s.size / 4, s.size, s.size / 2);
      ctx.restore();
    });
  }
}
