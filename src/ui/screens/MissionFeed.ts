import type { Career } from '../../domain/missions/Career';
import type { Mission } from '../../domain/missions/MissionBoard';
import { fill, text } from '../../i18n';
import { medalDisc, rankBadge, TIER_COLORS } from '../kit/insignia';
import { Sparks } from '../kit/Sparks';
import { C } from '../kit/theme';
import type { Ui } from '../kit/Ui';
import { missionTitle } from './MissionsScreen';

/** `shown`: the count the bar is at, which chases the real one. */
interface Note { readonly key: string; mission: Mission | null; readonly medal: { id: string; tier: number } | null; xp: number; shown: number; age: number; left: number; cheered: boolean }

const BOX = { x: 24, w: 380, h: 58, gap: 6 } as const;
/** Below the notices, above the head of the survivor. */
const RIBBON = { y: 272, w: 520, h: 134 } as const;
const SECONDS = { step: 2.6, done: 4.5, rank: 4.5, slide: 0.22 } as const;
const MAX_NOTES = 3;
const FESTIVE = [C.amber, C.green, C.cream, C.rust];

/** What the missions say while playing: each step forward, medals and new ranks. It never takes clicks. */
export class MissionFeed {
  private notes: Note[] = [];
  private promotion: { age: number } | null = null;
  private readonly sparks = new Sparks();

  progress(mission: Mission): void {
    const left = mission.done ? SECONDS.done : SECONDS.step;
    const same = this.notes.find((n) => n.key === mission.def.id);
    if (same) Object.assign(same, { mission, left, xp: mission.xp });
    else this.add({ key: mission.def.id, mission, medal: null, xp: mission.xp, shown: mission.count - 1, age: 0, left, cheered: false });
  }
  medal(medal: { id: string; tier: number }, xp: number): void {
    this.add({ key: `${medal.id}${medal.tier}`, mission: null, medal, xp, shown: 0, age: 0, left: SECONDS.done, cheered: false });
  }
  promote(): void { this.promotion = { age: 0 }; }
  clear(): void { this.notes = []; this.promotion = null; }

  /** What is still moving gives way to what has been won. */
  private add(note: Note): void {
    this.notes.push(note);
    if (this.notes.length <= MAX_NOTES) return;
    const spare = this.notes.findIndex((n) => n.mission !== null && !n.mission.done);
    this.notes.splice(Math.max(0, spare), 1);
  }

  draw(ui: Ui, career: Career, y: number, dt: number): void {
    this.notes.forEach((n) => { n.age += dt; n.left -= dt; });
    this.notes = this.notes.filter((n) => n.left > 0);
    this.notes.forEach((note, i) => this.drawNote(ui, note, y + i * (BOX.h + BOX.gap), dt));
    if (this.promotion) this.drawPromotion(ui, career, this.promotion, dt);
    this.sparks.draw(ui, dt);
  }

  private drawNote(ui: Ui, note: Note, y: number, dt: number): void {
    const inside = Math.min(1, note.age / SECONDS.slide, note.left / SECONDS.slide);
    const box = { ...BOX, x: BOX.x - (1 - inside) * (BOX.w + BOX.x + 20), y };
    const won = note.medal !== null || note.mission?.done === true;
    if (won && !note.cheered && note.age > SECONDS.slide) {
      note.cheered = true;
      this.sparks.burst(box.x + 40, y + BOX.h / 2, note.medal ? [TIER_COLORS[note.medal.tier], C.cream] : FESTIVE);
    }
    ui.plate(box, false);
    if (won) ui.rect({ x: box.x + 3, y: y + 3, w: box.w - 6, h: box.h - 6 }, C.green, 6, 0.12 + 0.3 * Math.max(0, 1 - note.age));
    const points = fill(text.career.points, { n: note.xp });
    if (note.medal) {
      medalDisc(ui, box.x + 40, y + 32, 17, note.medal);
      ui.text(text.medal[note.medal.id][0], box.x + 70, y + 20, { size: 19, weight: 700, max: 200 });
      ui.text(text.career.tiers[note.medal.tier - 1], box.x + 70, y + 41, { size: 18, color: TIER_COLORS[note.medal.tier] });
    } else if (note.mission) this.drawSteps(ui, note, note.mission, box, dt);
    if (won) ui.text(points, box.x + box.w - 22, y + 30, { size: 22, weight: 700, align: 'right', color: C.amber });
  }

  private drawSteps(ui: Ui, note: Note, mission: Mission, box: { x: number; y: number }, dt: number): void {
    const { count, done, def } = mission;
    note.shown += (count - note.shown) * Math.min(1, dt * 9);
    ui.glyph(done ? 'check' : 'flag', box.x + 40, box.y + 29, done ? 30 : 24, done ? C.green : C.amber);
    ui.text(missionTitle(mission), box.x + 66, box.y + 20, { size: 18, weight: 700, color: done ? C.green : C.cream, max: 206 });
    ui.bar({ x: box.x + 66, y: box.y + 35, w: 206, h: 11 }, note.shown / def.count, done ? C.green : C.amber, count / def.count);
    if (!done) ui.text(`${count}/${def.count}`, box.x + BOX.w - 22, box.y + 30, { size: 21, weight: 700, align: 'right' });
  }

  private drawPromotion(ui: Ui, career: Career, promotion: { age: number }, dt: number): void {
    const { age } = promotion;
    const box = { x: ui.w / 2 - RIBBON.w / 2, y: RIBBON.y, w: RIBBON.w, h: RIBBON.h };
    const middle = box.y + box.h / 2;
    if (age === 0) this.sparks.burst(ui.w / 2, middle, FESTIVE, 70, 640);
    promotion.age += dt;
    if (promotion.age > SECONDS.rank) { this.promotion = null; return; }
    // The badge lands with a bounce.
    const size = 1 + 1.2 * Math.exp(-age * 7) * Math.cos(age * 14);
    const inside = Math.min(1, (SECONDS.rank - age) / SECONDS.slide);
    ui.ctx.save();
    ui.ctx.translate(ui.w / 2, middle);
    ui.ctx.scale(inside, inside);
    ui.ctx.translate(-ui.w / 2, -middle);
    ui.plate(box, false);
    rankBadge(ui, box.x + 74, middle, 42 * size, career);
    ui.text(text.career.promoted, box.x + 136, box.y + 30, { size: 20, weight: 700, color: C.amber });
    ui.text(text.rank[career.title.id], box.x + 136, middle + 2, { size: 38, font: 'display', max: 360 });
    ui.text(text.career.gift, box.x + 136, box.y + box.h - 27, { size: 19, max: 360 });
    ui.ctx.restore();
  }
}
