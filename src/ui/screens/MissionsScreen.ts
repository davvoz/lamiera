import type { GameContext } from '../../app/GameContext';
import { CRATE_ROUND } from '../../config/missions';
import type { Career, Medal } from '../../domain/missions/Career';
import type { Loot } from '../../domain/missions/draw';
import type { Mission, MissionBoard } from '../../domain/missions/MissionBoard';
import { fill, itemName, text } from '../../i18n';
import type { Screen } from '../Screen';
import { medalDisc, rankBadge, rankShare, TIER_COLORS } from '../kit/insignia';
import { Sparks } from '../kit/Sparks';
import { C } from '../kit/theme';
import type { Box, Ui } from '../kit/Ui';
import { dialog, tabs } from '../kit/widgets';

const ROW = 54;
type Tab = 'missions' | 'medals';
/** In seconds: how long the crate shakes, how long between one thing and the next, and the whole. */
const OPENING = { shake: 1, each: 0.45, total: 5.5 } as const;
const PATH = { cell: 60, step: 68 } as const;
const MEDALS_PER_ROW = 5;

export const missionTitle = ({ def }: Pick<Mission, 'def'>): string => fill(text.mission[def.id][0], { n: def.count });

/** Rank, missions of the day and of the week, crates; on the other page the medals. */
export class MissionsScreen implements Screen {
  readonly pauses = true;
  readonly modal = true;
  private tab: Tab = 'missions';
  private opening: { readonly loot: Loot; age: number } | null = null;
  private readonly sparks = new Sparks();

  /** `shownXp`: the points as they were the last time, from which the bar starts filling. */
  constructor(private shownXp: number) {}

  draw(ui: Ui, game: GameContext, dt: number): void {
    const { area, closed } = dialog(ui, 1040, 690, text.missions.title);
    const { missions } = game;
    if (closed || !missions) { game.open(null); return; }
    this.tab = tabs(ui, area.x + area.w - 420, area.y - 65, [['missions', text.missions.today], ['medals', text.career.medals]], this.tab);
    this.drawRank(ui, missions.career, area, dt);
    const page = { x: area.x, y: area.y + 84, w: area.w, h: 460 };
    if (this.tab === 'missions') this.drawMissions(ui, game, missions, page, dt);
    else missions.career.medals.forEach((medal, i) => this.drawMedal(ui, medal, i, page));
    this.sparks.draw(ui, dt);
  }

  private drawRank(ui: Ui, career: Career, { x, y, w }: Box, dt: number): void {
    const { next, title, xp } = career;
    this.shownXp += (xp - this.shownXp) * Math.min(1, dt * 3);
    const share = rankShare(career, this.shownXp);
    rankBadge(ui, x + 34, y + 30, 29, career, share);
    ui.text(text.rank[title.id], x + 82, y + 14, { size: 28, font: 'display' });
    ui.bar({ x: x + 82, y: y + 38, w: 380, h: 16 }, share, C.amber, rankShare(career, xp));
    ui.text(next ? `${Math.round(Math.max(0, this.shownXp - title.xp))}/${next.xp - title.xp}` : String(xp), x + 476, y + 47, { size: 19, weight: 700, max: 120 });
    if (!next) return;
    ui.text(fill(text.career.next, { name: text.rank[next.id] }), x + w - 330, y + 10, { size: 18, color: C.muted, max: 326 });
    ui.glyph('gift', x + w - 312, y + 42, 32, C.amber);
    ui.text(next.crate === 'rich' ? text.missions.richCrate : text.career.reward, x + w - 284, y + 44, { size: 21, weight: 700, max: 280 });
  }

  private drawMissions(ui: Ui, game: GameContext, missions: MissionBoard, { x, y, w }: Box, dt: number): void {
    ui.text(text.missions.today, x + 4, y + 2, { size: 22, weight: 700, color: C.amber });
    ui.text(fill(text.missions.renews, { h: missions.calendar.hoursLeft }), x + w - 4, y + 2, { size: 19, align: 'right', color: C.muted });
    missions.daily.forEach((mission, i) => {
      const swap = missions.canSwap(i) ? (): void => { missions.swap(i); } : undefined;
      this.drawMission(ui, mission, { x, y: y + 20 + i * (ROW + 5), w, h: ROW }, swap);
    });
    this.drawCrate(ui, game, missions, { x, y: y + 206, w: 440, h: 132 }, dt);
    this.drawPath(ui, missions, { x: x + 452, y: y + 206, w: w - 452, h: 132 });
    this.drawWeek(ui, missions, { x, y: y + 362, w, h: 98 });
  }

  private drawMission(ui: Ui, mission: Mission, box: Box, swap?: () => void): void {
    const { def, count, done, xp } = mission;
    const middle = box.y + box.h / 2;
    const right = box.x + box.w - 18;
    const length = box.w > 800 ? 150 : 90;
    let room = length + 188;
    if (swap) room += 112;
    if (done) room = 230;
    ui.rect(box, C.night, 5, 0.55);
    if (done) ui.rect(box, C.green, 5, 0.1);
    ui.text(missionTitle(mission), box.x + 18, middle - 10, { size: 21, weight: 700, color: done ? C.green : C.cream, max: box.w - room - 20 });
    ui.text(text.mission[def.id][1], box.x + 18, middle + 14, { size: 18, color: C.muted, max: box.w - room - 20 });
    const points = fill(text.career.points, { n: xp });
    if (done) {
      ui.glyph('check', right - 14, middle, 28, C.green);
      ui.text(points, right - 42, middle + 1, { size: 21, weight: 700, color: C.green, align: 'right' });
      return;
    }
    ui.text(`${count}/${def.count}`, right, middle + 1, { size: 21, weight: 700, align: 'right' });
    ui.bar({ x: right - 72 - length, y: middle - 8, w: length, h: 16 }, count / def.count, C.amber);
    ui.text(points, right - 86 - length, middle + 1, { size: 19, weight: 700, color: C.amber, align: 'right' });
    if (!swap) return;
    const button = { x: right - length - 272, y: middle - 17, w: 98, h: 34 };
    if (ui.button(button, text.missions.swap, { size: 18, color: C.plateLight })) swap();
    if (ui.over(button)) ui.tooltip(text.missions.swap, [text.missions.swapHint]);
  }

  /** The crate to open or, if there is none, the one being worked for. What is inside is told only by opening it. */
  private drawCrate(ui: Ui, game: GameContext, missions: MissionBoard, box: Box, dt: number): void {
    ui.rect(box, C.night, 5, 0.55);
    if (this.opening) { this.drawOpening(ui, game, this.opening, box, dt); return; }
    const { crate, dayDone, daily } = missions;
    const [x, middle] = [box.x + 116, box.y + box.h / 2];
    if (!crate) {
      ui.glyph(dayDone ? 'check' : 'gift', box.x + 58, middle, 62, dayDone ? C.green : C.muted);
      ui.text(text.missions.crate, x, middle - 18, { size: 21, weight: 700, max: 306 });
      const line = dayDone ? text.missions.taken : fill(text.missions.missing, { n: daily.filter((m) => !m.done).length });
      ui.text(line, x, middle + 14, { size: 19, color: dayDone ? C.green : C.muted, max: 306 });
      return;
    }
    const time = performance.now() / 1000;
    ui.rect(box, C.amber, 5, 0.06 + 0.05 * Math.sin(time * 4));
    ui.stroke(box, C.amber, 2.5, 5);
    // Now and then something moves inside.
    const stir = Math.max(0, Math.sin(time * 2.4)) ** 8;
    ui.glyph('gift', box.x + 58 + Math.sin(time * 60) * 3 * stir, middle, 68 + 6 * stir, C.amber);
    const name = crate.grade === 'rich' ? text.missions.richCrate : text.missions.ready;
    ui.text(crate.source === 'rank' ? text.career.crate : name, x, box.y + 26, { size: 21, weight: 700, color: C.amber, max: 306 });
    ui.text(text.missions.wonder, x, box.y + 54, { size: 19, color: C.muted, max: 306 });
    const button = { x, y: box.y + 78, w: 240, h: 40 };
    ui.mark('claim', button);
    if (!ui.button(button, text.missions.claim, { size: 21 })) return;
    const loot = game.claimSupplies();
    if (loot) this.opening = { loot, age: 0 };
  }

  /** It shakes, bursts open, and one thing after the other jumps out. A click afterwards moves on to the next crate. */
  private drawOpening(ui: Ui, game: GameContext, opening: { readonly loot: Loot; age: number }, box: Box, dt: number): void {
    const [x, y] = [box.x + box.w / 2, box.y + box.h / 2];
    const { content, lucky } = opening.loot;
    const before = opening.age;
    opening.age += dt;
    const { age } = opening;
    if (age < OPENING.shake) {
      const force = (age / OPENING.shake) * 9;
      ui.glyph('gift', x + Math.sin(age * 70) * force, y - Math.abs(Math.sin(age * 34)) * force, 68 + force * 2, C.amber);
      return;
    }
    if (before < OPENING.shake) { this.sparks.burst(x, y, [C.amber, C.cream, C.rust], lucky ? 110 : 50, 560); game.sound('whoosh'); game.sound('done'); }
    const things = Object.entries(content);
    const step = (box.w - 20) / things.length;
    things.forEach(([id, qty], i) => {
      const own = age - OPENING.shake - i * OPENING.each;
      if (own <= 0) return;
      const size = 1 + 0.9 * Math.exp(-own * 8) * Math.cos(own * 16);
      const at = x + (i - (things.length - 1) / 2) * step;
      ui.icon(`i:${id}`, at, lucky ? y - 12 : y - 20, (lucky ? 46 : 62) * size);
      ui.text(`+${qty}`, at, y + 24, { size: 23, weight: 700, align: 'center', color: C.green });
      ui.text(itemName(id), at, y + 48, { size: 18, align: 'center', color: C.muted, max: step - 6 });
    });
    if (lucky) ui.text(text.missions.lucky, x, box.y + 16, { size: 21, font: 'display', align: 'center', color: C.amber, max: box.w - 20 });
    const allOut = age > OPENING.shake + things.length * OPENING.each;
    if (age > OPENING.total || (allOut && ui.clicked(box))) this.opening = null;
  }

  /** The seven crates in a row: those won, the one of today, and what lies ahead. They all look closed. */
  private drawPath(ui: Ui, missions: MissionBoard, box: Box): void {
    const { stage, dayDone, crate } = missions;
    ui.rect(box, C.night, 5, 0.55);
    ui.text(text.missions.path, box.x + 18, box.y + 22, { size: 21, weight: 700, max: box.w - 36 });
    CRATE_ROUND.forEach((grade, i) => {
      const cell = { x: box.x + 18 + i * PATH.step, y: box.y + 38, w: PATH.cell, h: PATH.cell };
      const [x, y] = [cell.x + PATH.cell / 2, cell.y + PATH.cell / 2];
      const won = i < stage || (i === stage && dayDone && (this.opening !== null || crate?.source !== 'day'));
      const rich = grade === 'rich';
      ui.rect(cell, C.night, 4, 0.8);
      ui.stroke(cell, i === stage ? C.amber : C.line, i === stage ? 3 : 1.5, 4);
      if (won) ui.glyph('check', x, y, 38, C.green);
      else ui.glyph('gift', x, y, rich ? 46 : 34, rich ? C.amber : C.muted);
      if (ui.over(cell)) ui.tooltip(rich ? text.missions.richCrate : fill(text.missions.numbered, { n: i + 1 }), [text.missions.wonder, text.missions.patient]);
    });
    ui.text(text.missions.lastRich, box.x + 18, box.y + 116, { size: 18, color: C.muted, max: box.w - 36 });
  }

  private drawWeek(ui: Ui, missions: MissionBoard, box: Box): void {
    const { weekly, prize } = missions;
    if (!weekly) return;
    ui.text(text.missions.week, box.x + 4, box.y + 2, { size: 22, weight: 700, color: C.amber });
    ui.text(weekly.done ? text.missions.nextWeek : text.missions.noHurry, box.x + box.w - 4, box.y + 2, { size: 19, align: 'right', color: C.muted });
    const row = { x: box.x, y: box.y + 20, w: box.w - 316, h: 78 };
    this.drawMission(ui, weekly, row);
    const reward = { x: row.x + row.w + 16, y: row.y, w: 300, h: row.h };
    ui.rect(reward, C.night, 5, 0.55);
    if (prize) ui.icon(`s:${prize}`, reward.x + 46, reward.y + 39, 78);
    else ui.glyph('gift', reward.x + 46, reward.y + 39, 44, C.amber);
    ui.text(text.missions.prize, reward.x + 98, reward.y + 26, { size: 18, color: C.muted, max: 190 });
    ui.text(prize ? text.structure[prize][0] : text.missions.richCrate, reward.x + 98, reward.y + 51, { size: 21, weight: 700, max: 190 });
    if (prize && ui.over(reward)) ui.tooltip(text.structure[prize][0], [text.structure[prize][1], text.missions.prizeHint]);
  }

  private drawMedal(ui: Ui, { def, count, tier, next }: Medal, index: number, page: Box): void {
    const [w, h] = [(page.w - 12 * (MEDALS_PER_ROW - 1)) / MEDALS_PER_ROW, (page.h - 12) / 2];
    const box = { x: page.x + (index % MEDALS_PER_ROW) * (w + 12), y: page.y + Math.floor(index / MEDALS_PER_ROW) * (h + 12), w, h };
    const x = box.x + w / 2;
    ui.rect(box, C.night, 5, 0.55);
    medalDisc(ui, x, box.y + 58, 34, { id: def.id, tier });
    ui.caption(text.medal[def.id][0], x, box.y + 112, w - 16, { size: 20, weight: 700, color: tier > 0 ? TIER_COLORS[tier] : C.cream });
    ui.caption(text.medal[def.id][1], x, box.y + 148, w - 20, { size: 18, color: C.muted });
    ui.bar({ x: box.x + 18, y: box.y + 178, w: w - 36, h: 11 }, next ? count / next : 1, TIER_COLORS[next ? tier + 1 : tier]);
    ui.text(next ? `${count}/${next}` : String(count), x, box.y + 205, { size: 19, weight: 700, align: 'center' });
  }
}
