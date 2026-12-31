import { VITALS } from '../../config/balance';
import { ITEMS } from '../../config/items';
import type { VitalId } from '../../config/types';
import { ResourceNode } from '../../domain/model/ResourceNode';
import type { Career } from '../../domain/missions/Career';
import type { Structure } from '../../domain/model/Structure';
import type { PowerGrid } from '../../domain/systems/PowerGrid';
import { MAX_GEARS } from '../../domain/systems/Crafting';
import type { GameContext } from '../../app/GameContext';
import { fill, gearName, itemName, text } from '../../i18n';
import type { Glyph } from '../kit/glyphs';
import { rankBadge } from '../kit/insignia';
import { C, VITAL_COLORS } from '../kit/theme';
import type { Box, Ui } from '../kit/Ui';
import { clockTime } from '../kit/widgets';
import { Minimap } from '../map/Minimap';
import { gearFace } from './gearFace';
import { HordePanel } from './HordePanel';
import { MissionFeed } from './MissionFeed';
import { MissionsScreen, missionTitle } from './MissionsScreen';

interface Floater { x: number; y: number; text: string; color: string; icon: string | null; age: number }
interface Notice { text: string; color: string; age: number; big: boolean }
/** Height of an entry above the nearby object. */
const ROW = 40;
/** Half width, at the foot of the object, of the area leading to the entries. */
const FOOT = 40;
/** Bottom row: the needs on the left, the menu buttons on the right, and between them the cells, which shrink in narrow windows. */
const VITALS_BOX = { x: 24, w: 300, h: 190 } as const;
const MENU = { step: 92, w: 84, h: 86, count: 4 } as const;
const HOTBAR = { cell: 78, gap: 8, split: 24, margin: 16 } as const;
/** On either side of the clock, in the room left between the panels of the narrowest window. */
const CLOCK = { w: 380, h: 76 } as const;
const TURN = { w: 40, gap: 6 } as const;
const TURNS: readonly { side: number; key: string; glyph: Glyph }[] = [{ side: -1, key: 'Z', glyph: 'rotateBack' }, { side: 1, key: 'X', glyph: 'rotate' }];
const QUICK: readonly { vital: VitalId; key: string }[] = [{ vital: 'hunger', key: '7' }, { vital: 'thirst', key: '8' }, { vital: 'health', key: '9' }];

/** Where the entries hang: right above a trench, over the top of everything else. */
function promptHeight(target: ResourceNode | Structure): number {
  if (target instanceof ResourceNode) return 1.3;
  return target.def.dug ? 0.35 : 1.5;
}

/** Best item to consume for a need, without waste. */
export function bestFor(vital: VitalId, count: (id: string) => number, missing: number): string | null {
  const useful = Object.keys(ITEMS).filter((id) => count(id) > 0 && (ITEMS[id].use?.[vital] ?? 0) > 5);
  const waste = (id: string): number => Math.abs((ITEMS[id].use?.[vital] ?? 0) - missing) + ((ITEMS[id].use?.health ?? 0) < 0 ? 60 : 0);
  return useful.toSorted((a, b) => waste(a) - waste(b))[0] ?? null;
}

export class Hud {
  private floaters: Floater[] = [];
  private notices: Notice[] = [];
  private readonly hordePanel = new HordePanel();
  private readonly minimap = new Minimap();
  readonly feed = new MissionFeed();
  /** The points when the missions were last looked at: opening them, the bar starts from there. */
  private seenXp: number | null = null;
  private readonly shown: Record<string, number> = { ...VITALS.start };
  /** The entries of the nearby object and the point of the screen where it rests on the ground. */
  private promptArea: { box: Box; foot: { x: number; y: number } } | null = null;

  gain(id: string, qty: number, x: number, y: number): void {
    const same = this.floaters.find((f) => f.icon === `i:${id}` && f.age < 0.25);
    const total = qty + (same ? Number(same.text.slice(1)) : 0);
    this.floaters = this.floaters.filter((f) => f !== same);
    const stacked = this.floaters.filter((f) => f.age < 0.5).length;
    this.floaters.push({ x, y, text: `+${total}`, color: C.cream, icon: `i:${id}`, age: -stacked * 0.1 });
  }
  pop(value: string, x: number, y: number, color: string): void { this.floaters.push({ x, y, text: value, color, icon: null, age: 0 }); }
  notify(value: string, color: string, big = false): void {
    if (this.notices.some((n) => n.text === value && n.age < 2)) return;
    this.notices = [...this.notices.slice(-3), { text: value, color, age: 0, big }];
  }
  /** The mouse is on the entries or on its way there: from the object upwards the area widens like a funnel up to them. */
  promptHovered(ui: Ui): boolean {
    if (!this.promptArea) return false;
    const { box, foot } = this.promptArea;
    if (ui.over(box)) return true;
    const bottom = box.y + box.h;
    const { x, y } = ui.mouse;
    if (y < bottom || y > foot.y) return false;
    const share = (foot.y - y) / Math.max(1, foot.y - bottom);
    const [left, right] = [foot.x - FOOT, foot.x + FOOT];
    return x >= left + (Math.min(left, box.x) - left) * share && x <= right + (Math.max(right, box.x + box.w) - right) * share;
  }
  clear(): void { this.floaters = []; this.notices = []; this.feed.clear(); }

  draw(ui: Ui, game: GameContext, dt: number): void {
    this.drawOrder(ui, game);
    this.drawFloaters(ui, game, dt);
    if (game.world.player.alive) { this.drawPrompt(ui, game); this.drawTask(ui, game); }
    this.drawClock(ui, game);
    this.drawTurns(ui, game);
    const below = this.hordePanel.draw(ui, game, 98);
    this.drawObjective(ui, game);
    // The menu of a clicked structure needs the room.
    const under = game.build.chosen ? 0 : this.drawSurroundings(ui, game);
    if (!game.build.active) {
      this.minimap.draw(ui, game, under + 16);
      this.drawVitals(ui, game, dt);
      this.drawHotbar(ui, game);
      this.drawCart(ui, game);
      this.drawMenu(ui, game);
    }
    this.drawNotices(ui, dt, 128 + below);
    if (game.missions) this.drawFeed(ui, game, game.missions.career, dt);
  }

  private drawVitals(ui: Ui, game: GameContext, dt: number): void {
    const { player } = game.world;
    const box = { ...VITALS_BOX, y: ui.h - 214 };
    ui.plate(box);
    (Object.keys(VITAL_COLORS) as VitalId[]).forEach((id, i) => {
      const y = box.y + 28 + i * 33;
      const value = player.vitals[id];
      this.shown[id] += (value - this.shown[id]) * Math.min(1, dt * 5);
      const alarm = value < 22 && Math.sin(performance.now() / 140) > 0;
      ui.glyph(id, box.x + 32, y, 24, alarm ? C.cream : VITAL_COLORS[id]);
      ui.bar({ x: box.x + 54, y: y - 8, w: 190, h: 16 }, value / 100, VITAL_COLORS[id], this.shown[id] / 100);
      ui.text(String(Math.ceil(value)), box.x + 282, y + 1, { size: 19, weight: 600, align: 'right', color: alarm ? C.red : C.cream });
      if (ui.over({ x: box.x, y: y - 16, w: box.w, h: 32 })) ui.tooltip(text.vital[id], id === 'morale' ? [text.tier[player.tier.id]] : []);
    });
  }

  private drawHotbar(ui: Ui, game: GameContext): void {
    const { player } = game.world;
    const { left, size } = hotbar(ui);
    const step = size + HOTBAR.gap;
    let x = left;
    const y = ui.h - size - 26;
    for (let i = 0; i < MAX_GEARS; i++, x += step) this.drawGearSlot(ui, game, { x, y, w: size, h: size }, i);
    x += HOTBAR.split;
    QUICK.forEach(({ vital, key }) => {
      const box = { x, y, w: size, h: size };
      const id = bestFor(vital, (item) => player.bag.count(item), 100 - player.vitals[vital]);
      ui.block(box);
      if (ui.cell(box) && id) game.consume(id);
      if (id) {
        ui.icon(`i:${id}`, x + size / 2, y + size / 2 + 2, size * 0.8);
        ui.text(String(player.bag.count(id)), x + size - 8, y + size - 13, { size: 19, weight: 700, align: 'right', shadow: true });
        if (ui.over(box)) ui.tooltip(itemName(id), [describeUse(id)]);
      } else ui.glyph(vital, x + size / 2, y + size / 2, size * 0.38, C.faint, 0.6);
      ui.text(key, x + 9, y + 14, { size: 18, weight: 700, color: C.muted });
      x += step;
    });
    const { gear } = player;
    const caption = gear ? gearName(gear) : text.ui.fists;
    const ammo = gear?.ammo ? `  ·  ${itemName(gear.ammo)} ${player.bag.count(gear.ammo)}` : '';
    ui.text(caption + ammo, left + 2, y - 17, { size: 19, weight: 600, shadow: true });
  }

  /** The cart in tow: how full it is, and a click to leave it there. */
  private drawCart(ui: Ui, game: GameContext): void {
    const { load } = game.world.towing;
    if (!load) return;
    const { left, size } = hotbar(ui);
    const box = { x: left, y: ui.h - size - 116, w: 360, h: 58 };
    ui.plate(box);
    ui.icon('s:cart', box.x + 36, box.y + 28, 48);
    ui.text(fill(text.ui.weight, { a: Math.round(load.weight), b: load.capacity }), box.x + 68, box.y + 21, { size: 18, weight: 600, max: 128 });
    ui.bar({ x: box.x + 68, y: box.y + 36, w: 128, h: 9 }, load.weight / load.capacity, C.amber);
    const leave = { x: box.x + 212, y: box.y + 10, w: 132, h: 38 };
    ui.mark('unhitch', leave);
    if (ui.button(leave, text.ui.unhitch, { size: 19, color: C.plateLight })) game.unhitch();
  }

  private drawGearSlot(ui: Ui, game: GameContext, box: Box, index: number): void {
    const { player } = game.world;
    const gear = player.gears[index];
    ui.block(box);
    if (ui.cell(box, { active: player.equipped === index }) && gear) player.equip(index);
    if (gear) gearFace(ui, gear, box);
    ui.text(String(index + 1), box.x + 9, box.y + 14, { size: 18, weight: 700, color: C.muted });
  }

  /** With the horde close by the buttons disappear: an aiming click must not open a menu. The keys remain. */
  private drawMenu(ui: Ui, game: GameContext): void {
    if (game.world.horde.active) return;
    const entries: [Glyph, string, string, () => void, string?][] = [
      ['hammer', 'B', text.ui.build, () => game.build.toggle(), 'menu:build'], ['gear', 'C', text.ui.craft, () => game.sound('menu:craft'), 'menu:craft'], ['bag', 'I', text.ui.bag, () => game.sound('menu:bag')],
      ['pause', 'P', text.ui.help, () => game.sound('menu:pause')],
    ];
    entries.forEach(([glyph, key, label, run, name], i) => {
      const box = { x: ui.w - 24 - (entries.length - i) * MENU.step + 8, y: ui.h - 110, w: MENU.w, h: MENU.h };
      if (name) ui.mark(name, box);
      ui.plate(box);
      if (ui.over(box)) { ui.rect({ x: box.x + 3, y: box.y + 3, w: box.w - 6, h: box.h - 6 }, C.amber, 6, 0.13); ui.tooltip(`${label} (${key})`); }
      ui.glyph(glyph, box.x + 42, box.y + 36, 38, C.cream);
      ui.text(key, box.x + 42, box.y + 68, { size: 18, weight: 700, align: 'center', color: C.amber });
      if (ui.clicked(box)) run();
    });
    this.drawQueue(ui, game);
  }

  private drawQueue(ui: Ui, game: GameContext): void {
    const { queue } = game.world.crafting;
    queue.slice(0, 5).forEach((job, i) => {
      const box = { x: ui.w - 24 - (i + 1) * 62, y: ui.h - 186, w: 56, h: 56 };
      ui.cell(box, { active: i === 0 });
      if (job.id === 'gear') ui.glyph('hammer', box.x + 28, box.y + 26, 32);
      else ui.icon(`i:${job.id}`, box.x + 28, box.y + 26, 46);
      if (i === 0) ui.bar({ x: box.x + 5, y: box.y + 46, w: 46, h: 6 }, job.elapsed / job.time, C.amber);
    });
  }

  private drawClock(ui: Ui, game: GameContext): void {
    const { clock, horde, weather } = game.world;
    const box = { x: (ui.w - CLOCK.w) / 2, y: 18, ...CLOCK };
    ui.plate(box);
    ui.text(fill(text.ui.day, { n: clock.day }), box.x + 30, box.y + 27, { size: 25, font: 'display' });
    ui.text(clockTime(clock.hour), box.x + 190, box.y + 27, { size: 25, font: 'display', color: C.amber, align: 'center' });
    ui.glyph(clock.isNight ? 'moon' : 'sun', box.x + 262, box.y + 26, 25, clock.isNight ? C.blue : C.amber);
    if (weather.state !== 'clear') ui.glyph(weather.state, box.x + 296, box.y + 26, 25, C.muted);
    const left = horde.hoursLeft(game.world);
    const near = left < 6;
    const pulse = near && Math.sin(performance.now() / 260) > 0;
    ui.glyph('skull', box.x + 40, box.y + 55, 20, near ? C.red : C.muted);
    ui.bar({ x: box.x + 58, y: box.y + 49, w: 200, h: 12 }, 1 - Math.min(1, left / 38), near ? C.red : C.rust);
    ui.text(horde.active ? text.ui.hordeNow : fill(text.ui.horde, { h: Math.ceil(left) }), box.x + 268, box.y + 56, { size: 18, weight: 600, color: pulse || horde.active ? C.red : C.cream, max: 102 });
  }

  /** Turns the view without a wheel to hold down, which touchpads do not have. Like the menu, it makes way for the horde. */
  private drawTurns(ui: Ui, game: GameContext): void {
    if (game.world.horde.active) return;
    TURNS.forEach(({ side, key, glyph }) => {
      const box = { x: ui.w / 2 + side * (CLOCK.w / 2 + TURN.gap + TURN.w / 2) - TURN.w / 2, y: 18, w: TURN.w, h: CLOCK.h };
      ui.plate(box);
      if (ui.over(box)) { ui.rect({ x: box.x + 3, y: box.y + 3, w: box.w - 6, h: box.h - 6 }, C.amber, 6, 0.13); ui.tooltip(`${text.ui.turnView} (${key})`); }
      ui.glyph(glyph, box.x + TURN.w / 2, box.y + 29, 27, C.cream);
      ui.text(key, box.x + TURN.w / 2, box.y + 57, { size: 18, weight: 700, align: 'center', color: C.amber });
      if (ui.held(box)) game.turnView(side);
    });
  }

  private drawObjective(ui: Ui, game: GameContext): void {
    if (game.build.active) return;
    const { objectives } = game.world;
    const goal = objectives.current;
    if (!goal) { this.drawMissions(ui, game, 18); return; }
    // The next objective can wait: somebody is coming.
    const fighting = game.lesson?.teach === 'strike';
    const [title, hint] = fighting ? text.tutorial.strike : text.objective[goal.id];
    const box = { x: 24, y: 18, w: 380, h: 84 };
    ui.plate(box);
    ui.text(title, box.x + 26, box.y + 30, { size: 22, weight: 700, color: C.amber, max: 280 });
    ui.text(hint, box.x + 26, box.y + 58, { size: 18, color: C.muted, max: 330 });
    if (goal.count > 1 && !fighting) ui.text(`${Math.min(goal.count, objectives.progress)}/${goal.count}`, box.x + box.w - 26, box.y + 30, { size: 21, weight: 700, align: 'right' });
    // Never both in one frame: the click that skips the tutorial would also open the missions, which take its place.
    if (game.lesson) this.drawLessons(ui, game, box.y + box.h + 12);
    else this.drawMissions(ui, game, box.y + box.h + 12);
  }

  /** Below whatever is showing in that corner. */
  private drawFeed(ui: Ui, { world, build }: GameContext, career: Career, dt: number): void {
    const goal = build.active || !world.objectives.current ? 0 : 96;
    const plate = build.active || world.horde.active ? 0 : 66;
    this.feed.draw(ui, career, 18 + goal + plate, dt);
  }

  /** The missions of the day in one line; a click opens them. Like the menu, it makes way for the horde. */
  private drawMissions(ui: Ui, game: GameContext, y: number): void {
    const { missions, world } = game;
    if (!missions || world.horde.active) return;
    const box = { x: 24, y, w: 380, h: 58 };
    const ready = missions.crate !== null;
    const pulse = ready && Math.sin(performance.now() / 260) > 0;
    ui.mark('missions', box);
    ui.plate(box);
    const { career } = missions;
    this.seenXp ??= career.xp;
    if (ready) ui.glyph('gift', box.x + 38, box.y + 28, pulse ? 32 : 28, C.amber);
    else rankBadge(ui, box.x + 38, box.y + 29, 18, career);
    ui.text(ready ? text.missions.ready : text.rank[career.title.id], box.x + 66, box.y + 30, { size: 20, weight: 700, color: pulse ? C.amber : C.cream, max: 164 });
    missions.daily.forEach((m, i) => ui.bar({ x: box.x + 242 + i * 40, y: box.y + 23, w: 34, h: 13 }, m.count / m.def.count, m.done ? C.green : C.amber));
    if (ui.over(box)) {
      ui.rect({ x: box.x + 3, y: box.y + 3, w: box.w - 6, h: box.h - 6 }, C.amber, 6, 0.1);
      ui.tooltip(text.missions.today, missions.daily.map((m) => `${missionTitle(m)} · ${m.count}/${m.def.count}`));
    }
    if (!ui.clicked(box)) return;
    game.open(new MissionsScreen(this.seenXp));
    this.seenXp = career.xp;
  }

  /** How far the guide has got, and the way out for whoever does not need it. */
  private drawLessons(ui: Ui, game: GameContext, y: number): void {
    const { lesson } = game;
    if (!lesson) return;
    const box = { x: 24, y, w: 380, h: 58 };
    ui.plate(box);
    // As many as they are, they stop short of the button.
    const step = 152 / lesson.steps;
    for (let i = 0; i < lesson.steps; i++) ui.rect({ x: box.x + 26 + i * step, y: box.y + 25, w: step - 7, h: 8 }, i <= lesson.step ? C.amber : C.faint, 4, i < lesson.step ? 0.5 : 1);
    if (ui.button({ x: box.x + box.w - 194, y: box.y + 11, w: 176, h: 36 }, text.tutorial.skip, { size: 18, color: C.plateLight })) game.skipTutorial();
  }

  /** Returns the bottom edge of the panel. */
  private drawSurroundings(ui: Ui, game: GameContext): number {
    const { noise, power, survival } = game.world;
    const nets = power.nets.filter((net) => net.consumers.length > 0 || net.produced > 0);
    const box = { x: ui.w - 284, y: 18, w: 260, h: nets.length > 0 ? 112 : 80 };
    ui.plate(box);
    ui.glyph('noise', box.x + 32, box.y + 27, 24, noise.level > 0.35 ? C.red : C.cream);
    ui.bar({ x: box.x + 56, y: box.y + 20, w: 178, h: 13 }, noise.level, noise.level > 0.35 ? C.red : C.amber);
    if (ui.over({ x: box.x, y: box.y, w: box.w, h: 42 })) ui.tooltip(text.ui.noise);
    const { enclosed, roofed } = survival.shelter;
    let place = text.ui.outdoors;
    if (enclosed) place = roofed ? text.ui.sheltered : text.ui.indoors;
    ui.glyph('home', box.x + 32, box.y + 56, 24, enclosed && roofed ? C.green : C.faint);
    ui.text(place, box.x + 56, box.y + 57, { size: 19, weight: 600 });
    if (nets.length === 0) return box.y + box.h;
    const [produced, wanted] = nets.reduce(([a, b], net) => [a + net.produced, b + net.wanted], [0, 0]);
    ui.glyph('power', box.x + 32, box.y + 86, 24, produced >= wanted ? C.green : C.red);
    ui.text(fill(text.ui.power, { a: Math.round(wanted), b: Math.round(produced) }), box.x + 56, box.y + 87, { size: 19, weight: 600 });
    return box.y + box.h;
  }

  /** A ring on the ground where you are heading, red on whoever you attack: the click was understood. */
  private drawOrder(ui: Ui, game: GameContext): void {
    const { current } = game.world.orders;
    if (!current) return;
    const { target: { x, y } } = current;
    const reach = 'rect' in current.target ? Math.max(current.target.rect.w, current.target.rect.h) / 2 + 0.1 : 0.4;
    const [at, side] = [game.locate(x, 0.03, y), game.locate(x + Math.cos(game.viewYaw) * reach, 0.03, y - Math.sin(game.viewYaw) * reach)];
    const radius = Math.hypot(side.x - at.x, side.y - at.y) * (1 + Math.sin(performance.now() / 130) * 0.08);
    const { ctx } = ui;
    [['rgba(15,10,7,0.7)', 7], [current.kind === 'attack' ? C.red : C.amber, 3.5]].forEach(([color, width]) => {
      ctx.strokeStyle = color as string;
      ctx.lineWidth = width as number;
      ctx.beginPath(); ctx.ellipse(at.x, at.y, radius, radius * 0.8, 0, 0, 6.3); ctx.stroke();
    });
  }

  private drawPrompt(ui: Ui, game: GameContext): void {
    const { current } = game.world.interaction;
    this.promptArea = null;
    // While learning to gather there is one thing to look at: the one the guide points at. The keys work all the same.
    if (!current || game.build.active || game.lesson?.teach === 'gather') return;
    const { target, prompts } = current;
    const isNode = target instanceof ResourceNode;
    const at = game.locate(target.x, promptHeight(target), target.y);
    const name = isNode ? text.node[target.defId] : text.structure[target.defId][0];
    const status = isNode ? null : statusLine(target, game.world.power);
    const lines = prompts.slice(0, 2);
    const labels = lines.map((p) => promptLabel(p.id, game));
    ui.ctx.font = '600 20px "Barlow Semi Condensed"';
    const width = Math.max(...labels.map((l) => ui.ctx.measureText(l).width + 66), ui.ctx.measureText(name).width + 34, status ? ui.ctx.measureText(status).width + 34 : 0);
    const height = 36 + (status ? 24 : 0) + lines.length * ROW;
    const box = { x: Math.min(ui.w - width - 10, Math.max(10, at.x - width / 2)), y: Math.max(110, at.y - height - 14), w: width, h: height };
    this.promptArea = { box, foot: game.locate(target.x, 0, target.y) };
    ui.rect(box, C.night, 6, 0.82);
    ui.rect({ ...box, h: 3 }, C.rust, 2);
    ui.text(name, box.x + 14, box.y + 19, { size: 18, weight: 700, color: C.muted });
    if (status) ui.text(status, box.x + 14, box.y + 42, { size: 18, color: C.amber });
    lines.forEach((p, i) => {
      const row = { x: box.x + 8, y: box.y + (status ? 57 : 33) + i * ROW, w: width - 16, h: ROW - 5 };
      if (this.drawChoice(ui, row, labels[i], i === 0 ? 'E' : 'G', p.enabled, game.handsOn)) game.interact(i);
    });
  }

  /** An entry: a button when the mouse is free, a reminder of the key when it is needed for fighting. */
  private drawChoice(ui: Ui, row: Box, label: string, key: string, enabled: boolean, clickable: boolean): boolean {
    if (clickable) ui.block(row);
    const pressed = clickable && ui.cell(row, { enabled });
    const middle = row.y + row.h / 2 + 1;
    ui.text(label, row.x + 12, middle, { size: 20, weight: 600, alpha: enabled ? 1 : 0.45 });
    ui.text(key, row.x + row.w - 10, middle, { size: 18, weight: 700, align: 'right', color: C.muted, alpha: enabled ? 1 : 0.45 });
    return pressed;
  }

  private drawTask(ui: Ui, game: GameContext): void {
    const { player } = game.world;
    const { task } = player;
    if (!task) return;
    const at = game.locate(player.x, 2.3, player.y);
    if (task.kind === 'sleep') { ui.text(text.ui.sleeping, ui.w / 2, ui.h * 0.62, { size: 26, align: 'center', shadow: true }); return; }
    const { ctx } = ui;
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(15,10,7,0.8)';
    ctx.beginPath(); ctx.arc(at.x, at.y, 22, 0, 6.3); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.strokeStyle = task.kind === 'activity' ? C.violet : C.amber;
    ctx.beginPath(); ctx.arc(at.x, at.y, 22, -Math.PI / 2, -Math.PI / 2 + (task.elapsed / task.total) * Math.PI * 2); ctx.stroke();
    ui.glyph(task.kind === 'activity' ? 'morale' : 'bag', at.x, at.y, 22);
  }

  private drawFloaters(ui: Ui, game: GameContext, dt: number): void {
    this.floaters.forEach((f) => { f.age += dt; });
    this.floaters = this.floaters.filter((f) => f.age < 1.3);
    this.floaters.filter((f) => f.age >= 0).forEach((f) => {
      const at = game.locate(f.x, 1.4, f.y);
      const y = at.y - f.age * 62;
      const alpha = Math.min(1, (1.3 - f.age) * 2.5);
      if (f.icon) ui.icon(f.icon, at.x - 18, y, 38, alpha);
      ui.text(f.text, f.icon ? at.x + 4 : at.x, y, { size: f.icon ? 24 : 21, weight: 700, color: f.color, alpha, shadow: true, align: f.icon ? 'left' : 'center' });
    });
  }

  private drawNotices(ui: Ui, dt: number, top: number): void {
    this.notices.forEach((n) => { n.age += dt; });
    this.notices = this.notices.filter((n) => n.age < (n.big ? 5 : 3.4));
    let y = top - (this.notices[0]?.big ? 27 : 17);
    this.notices.forEach((n) => {
      const half = n.big ? 27 : 17;
      y += half;
      const alpha = Math.min(1, n.age * 6, ((n.big ? 5 : 3.4) - n.age) * 2);
      ui.text(n.text, ui.w / 2, y, { size: n.big ? 44 : 25, font: n.big ? 'display' : 'body', weight: 700, color: n.color, align: 'center', alpha, shadow: true });
      y += half;
    });
  }
}

/** Centered on the screen if there is room; otherwise squeezed between its neighbours. */
function hotbar(ui: Ui): { left: number; size: number } {
  const cells = MAX_GEARS + QUICK.length;
  const from = VITALS_BOX.x + VITALS_BOX.w + HOTBAR.margin;
  const to = ui.w - 24 - MENU.count * MENU.step + 8 - HOTBAR.margin;
  const size = Math.min(HOTBAR.cell, Math.floor((to - from - HOTBAR.split + HOTBAR.gap) / cells) - HOTBAR.gap);
  const total = cells * (size + HOTBAR.gap) - HOTBAR.gap + HOTBAR.split;
  return { size, left: Math.max(from, Math.min(to - total, (ui.w - total) / 2)) };
}

/** Effect of what is consumed, or what a kept item is for. */
export function describeUse(id: string): string {
  return text.itemNote[id] ?? Object.entries(ITEMS[id].use ?? {}).map(([vital, amount]) => `${text.vital[vital as VitalId]} ${amount > 0 ? '+' : ''}${amount}`).join('  ');
}

function promptLabel(id: string, game: GameContext): string {
  const label = text.prompt[id] ?? id;
  if (!id.startsWith('do.')) return label;
  return `${label} · ${fill(text.ui.interest, { n: Math.round(game.world.player.noveltyOf(id.slice(3)) * 100) })}`;
}

function statusLine(structure: Structure, power: PowerGrid): string | null {
  if (structure.def.watts !== undefined && structure.on && !structure.powered) return power.netOf(structure) ? text.status.nopower : text.status.nogrid;
  const status = structure.behaviors.map((b) => b.status()).find((s) => s !== null);
  return status ? fill(text.status[status.id], status.params) : null;
}
