import { BUILDING, SAVE } from '../config/balance';
import { OBJECTIVES } from '../config/objectives';
import { AIM, CLICK_DANGER, TOUCH_HEIGHTS } from '../config/controls';
import { ITEMS } from '../config/items';
import type { VitalId } from '../config/types';
import { AudioEngine } from '../audio/AudioEngine';
import { SoundDirector } from '../audio/SoundDirector';
import type { Prompt } from '../domain/behaviors/Behavior';
import { distToRect, type Point } from '../domain/core/math';
import { deserialize, serialize } from '../domain/save';
import type { Loot } from '../domain/missions/draw';
import type { MissionBoard } from '../domain/missions/MissionBoard';
import type { Interaction } from '../domain/systems/Interaction';
import type { ResourceNode } from '../domain/model/ResourceNode';
import type { Structure } from '../domain/model/Structure';
import { World } from '../domain/World';
import { WorldGenerator } from '../domain/WorldGenerator';
import { fill, gearName, itemName, text } from '../i18n';
import type { Platform } from '../infra/platform/Platform';
import type { SaveRepository, SlotSummary } from '../infra/SaveRepository';
import { C } from '../ui/kit/theme';
import { Ui } from '../ui/kit/Ui';
import type { Screen } from '../ui/Screen';
import { BagScreen, StorageScreen } from '../ui/screens/BagScreen';
import { BuildPanel } from '../ui/screens/BuildPanel';
import { CraftScreen } from '../ui/screens/CraftScreen';
import { headcountLabel, sidesLabel } from '../ui/screens/HordePanel';
import { drawCoach } from '../ui/screens/Coach';
import { bestFor, Hud } from '../ui/screens/Hud';
import { LoadingScreen } from '../ui/screens/LoadingScreen';
import { MapScreen } from '../ui/screens/MapScreen';
import { MiniGameScreen } from '../ui/screens/MiniGameScreen';
import { NightReportScreen } from '../ui/screens/NightReportScreen';
import { DeathScreen, PauseScreen, TitleScreen } from '../ui/screens/TitleScreens';
import type { GameView } from '../view/GameView';
import { BuildMode, type Handling } from './BuildMode';
import type { GameContext } from './GameContext';
import type { GraphicsChoice } from './GraphicsChoice';
import type { Input } from './Input';
import type { LanguageChoice } from './LanguageChoice';
import { PointerOrders } from './PointerOrders';
import type { Progress, Tutorial } from './Tutorial';
import { ViewTurn } from './ViewTurn';

const STEP = 1 / 60;
/** While choosing a place or looking into a structure, the ground out of its reach is darker. */
const OUTSIDE_SHADE = 0.5;
const MAX_STEPS = 60;
const HANDLING_KEYS = ['relocate', 'rotate', 'dismantle'] as const satisfies readonly Handling[];
const TONES = { info: C.cream, good: C.green, warn: C.amber, bad: C.red } as const;

/** What the game needs from outside: where it runs, what it keeps. */
export interface Services { readonly platform: Platform; readonly saves: SaveRepository; readonly language: LanguageChoice; readonly graphics: GraphicsChoice; readonly tutorial: Tutorial; readonly missions: MissionBoard }

/** Connects domain, view, interface and audio. The rules of the game do not live here. */
export class GameController implements GameContext {
  world!: World;
  readonly build = new BuildMode();
  private readonly viewTurn = new ViewTurn();
  private readonly pointer: PointerOrders;
  private readonly hud = new Hud();
  private readonly buildPanel = new BuildPanel();
  private readonly audio = new AudioEngine();
  private readonly sounds = new SoundDirector(this.audio);
  private readonly ui: Ui;
  private screen: Screen | null = new LoadingScreen();
  private playing = false;
  /** The current click started on the world, not on a button. */
  private worldPress = false;
  /** The slot of the game in progress. */
  private slot = 0;
  private sinceSuspend = 0;
  private readonly platform: Platform;
  private readonly saves: SaveRepository;
  private readonly language: LanguageChoice;
  readonly graphics: GraphicsChoice;
  private readonly tutorial: Tutorial;
  private readonly board: MissionBoard;

  constructor(private readonly view: GameView, uiCanvas: HTMLCanvasElement, private readonly input: Input, { platform, saves, language, graphics, tutorial, missions }: Services) {
    this.platform = platform;
    this.saves = saves;
    this.language = language;
    this.graphics = graphics;
    this.tutorial = tutorial;
    this.board = missions;
    this.listenToMissions();
    this.ui = new Ui(uiCanvas, input, view.icons);
    this.pointer = new PointerOrders(view);
    this.ui.onPress = () => this.audio.play('click');
    input.anyGesture = () => this.audio.start();
    this.audio.prepare();
    platform.onMute((muted) => { this.audio.muted = muted; });
    platform.onSaveFailure(() => this.say(text.message.saveFailed, 'bad'));
    this.adopt(this.titleWorld());
  }

  private freshWorld(): World { return new WorldGenerator(Math.floor(Math.random() * 1e9)).generate(); }

  private worldIn(slot: number): World {
    const saved = this.saves.load(slot);
    return saved ? deserialize(saved) : this.freshWorld();
  }
  /** Behind the title you see the last saved game. */
  private titleWorld(): World {
    const times = this.slots.map((slot) => slot?.savedAt ?? 0);
    return this.worldIn(times.indexOf(Math.max(...times)));
  }

  get slots(): readonly (SlotSummary | null)[] { return this.saves.slots; }
  get volume(): number { return this.audio.volume; }
  set volume(v: number) { this.audio.volume = v; }
  get loaded(): number { return this.view.loaded; }
  switchLanguage(): void { this.language.next(); }
  switchGraphics(): void { this.graphics.next(); }

  resize(width: number, height: number, ratio: number): void {
    this.view.stage.resize(width, height, ratio);
    this.ui.resize(width, height, ratio);
  }

  /** Connects a world to everything that observes it. */
  adopt(world: World): void {
    this.world = world;
    this.build.exit();
    this.hud.clear();
    this.view.bind(world);
    this.sounds.bind(world);
    this.tutorial.bind(world);
    this.listen(world);
    // After the others: what was opened is safe only once the checkpoint has been written.
    this.board.bind(world, this.slot);
  }

  private listenToMissions(): void {
    const { events } = this.board;
    events.on('progress', ({ mission }) => {
      this.hud.feed.progress(mission);
      // The closer it gets, the higher the note.
      if (mission.done) this.audio.play('done');
      else this.audio.play('blip', 0.5, 1 + (mission.count / mission.def.count) * 0.7);
    });
    events.on('medal', ({ id, tier, xp }) => { this.hud.feed.medal({ id, tier }, xp); this.audio.play('done', 1, 1.25); });
    events.on('rankUp', () => {
      this.hud.feed.promote();
      this.audio.play('whoosh');
      this.audio.play('done', 1, 0.8);
      this.platform.celebrate();
    });
    events.on('crateReady', () => this.hud.notify(text.missions.allDone, C.green, true));
    events.on('weeklyDone', ({ prize }) => {
      this.hud.notify(prize ? fill(text.missions.won, { name: text.structure[prize][0] }) : text.missions.weekDone, C.green, true);
      this.audio.play('done');
      this.platform.celebrate();
    });
  }

  private listen(world: World): void {
    const { events } = world;
    events.on('gain', ({ id, qty, x, y }) => { this.hud.gain(id, qty, x, y); if (world.player.overweight) this.say(text.message.overweight, 'warn'); });
    events.on('zombieHit', ({ zombie, damage }) => this.hud.pop(String(Math.round(damage)), zombie.x, zombie.y, C.amber));
    events.on('assembled', ({ gear }) => this.say(fill(text.message.assembled, { name: gearName(gear) }), 'good'));
    events.on('gearBroken', ({ gear }) => this.say(fill(text.message.gearBroken, { name: gearName(gear) }), 'bad'));
    events.on('objective', ({ id }) => {
      this.say(fill(text.message.objective, { name: text.objective[id][0] }), 'good');
      this.reportProgress();
      if (OBJECTIVES.find((goal) => goal.id === id)?.milestone) this.platform.celebrate();
    });
    events.on('activityDone', ({ gain }) => this.say(fill(text.message.activity, { gain }), 'good'));
    events.on('weather', ({ state }) => this.say(text.message[state]));
    events.on('dryFire', () => this.say(fill(text.message.dry, { ammo: itemName(world.player.gear?.ammo ?? '') }), 'warn'));
    events.on('unreachable', () => this.say(text.message.unreachable, 'warn'));
    events.on('refused', ({ problem }) => this.say(text.problem[problem], 'warn'));
    events.on('zombieScream', () => this.say(text.message.screamer, 'bad'));
    events.on('visitor', () => this.say(text.message.interrupted, 'warn'));
    events.on('hordeForecast', ({ plan }) => {
      const [name, hint] = text.hordeKind[plan.kind];
      this.say(fill(text.message.hordeForecast, { name, side: sidesLabel(plan) }), 'warn');
      this.say(hint);
    });
    events.on('hordeIntel', ({ plan }) => this.say(fill(text.message.hordeIntel, { list: headcountLabel(plan) }), 'good'));
    events.on('hordeSoon', ({ plan, hours }) => this.say(fill(text.message.hordeSoon, { hours, side: sidesLabel(plan) }), 'warn'));
    events.on('hordeStart', ({ plan }) => this.hud.notify(fill(text.message.hordeStart, { size: plan.size, side: sidesLabel(plan) }), C.red, true));
    events.on('hordeEnd', () => {
      this.hud.notify(text.message.hordeEnd, C.green, true);
      const { spoils } = world.night;
      if (spoils > 0) this.say(fill(text.message.spoils, { n: spoils }), 'good');
    });
    events.on('dawn', ({ day }) => { this.hud.notify(fill(text.message.dawn, { day }), C.cream, true); });
    events.on('checkpoint', () => { if (this.save()) this.say(text.message.saved, 'good'); });
    events.on('checkpointDelayed', () => this.say(text.message.saveWaits, 'warn'));
    events.on('openStation', ({ id }) => this.open(new CraftScreen('recipes', id)));
    events.on('openStorage', ({ structure }) => this.open(new StorageScreen(structure)));
    events.on('openMinigame', ({ id, structure }) => this.open(new MiniGameScreen(id, structure)));
    // Whoever dies goes back to the checkpoint: reloading the page must not save them.
    events.on('playerDied', ({ by, exposed }) => { this.saves.dropSuspended(this.slot); this.open(new DeathScreen(by, exposed)); });
  }

  // ── Requests from the screens ───────────────────────────────
  open(screen: Screen | null): void {
    const previous = this.screen;
    this.screen = screen;
    previous?.close?.(this);
    if (screen) this.build.exit();
  }
  enter(): void {
    this.platform.loadingStop();
    this.reportProgress();
    if (this.slots.some((slot) => slot !== null)) { this.open(new TitleScreen()); return; }
    // The new world is already there, behind the loading screen.
    this.startPlaying();
    this.save();
  }
  /** The furthest game counts. */
  private reportProgress(): void {
    const reached = Math.max(this.world.objectives.index, ...this.slots.map((slot) => slot?.goals ?? 0));
    this.platform.reportProgress(Math.floor((reached / OBJECTIVES.length) * 100));
  }
  startPlaying(): void {
    this.playing = true;
    this.open(null);
  }
  playSlot(slot: number): void {
    this.slot = slot;
    this.adopt(this.worldIn(slot));
    this.startPlaying();
    // The start is the first checkpoint: whoever dies before dusk restarts from here.
    if (!this.slots[slot]) this.save();
  }
  eraseSlot(slot: number): void { this.saves.erase(slot); }
  /** Whatever was set aside is dropped on dying: what is left in the slot is the checkpoint. */
  get checkpoint(): SlotSummary | null { return this.slots[this.slot]; }
  retry(): void { this.playSlot(this.slot); }
  quitToTitle(): void {
    this.playing = false;
    this.saves.dropSuspended(this.slot);
    this.adopt(this.titleWorld());
    this.open(new TitleScreen());
  }
  say(message: string, tone: keyof typeof TONES = 'info'): void { this.hud.notify(message, TONES[tone]); }
  sound(id: string): void {
    if (id === 'menu:craft') this.open(new CraftScreen());
    else if (id === 'menu:bag') this.open(new BagScreen());
    else if (id === 'menu:pause') this.open(new PauseScreen());
    else this.audio.play(id);
  }
  locate(x: number, height: number, y: number): Point {
    const at = this.view.rig.toScreen(x, height, y);
    return { x: at.x / this.ui.scale, y: at.y / this.ui.scale };
  }
  get viewYaw(): number { return this.view.rig.yaw; }
  turnView(side: number): void { this.viewTurn.press(side); }
  get lesson(): Progress | null { return this.tutorial.progress(this.world); }
  skipTutorial(): void { this.tutorial.skip(); }
  get missions(): MissionBoard | null { return this.lesson ? null : this.board; }
  claimSupplies(): Loot | null {
    const loot = this.board.claim();
    if (loot) this.say(text.missions.claimed, 'good');
    return loot;
  }
  toggleMap(): void {
    if (this.world.cartography.hasMap) this.toggle(MapScreen, () => new MapScreen());
    else this.say(text.map.missing, 'warn');
  }
  mendAll(): void {
    const result = this.world.maintenance.mendAll();
    if ('problem' in result) { this.say(text.mend[result.problem], result.problem === 'intact' ? 'info' : 'warn'); return; }
    const { targets, left } = result;
    this.say(fill(left > 0 ? text.message.mendedSome : text.message.mended, { n: targets.length, left }), left > 0 ? 'warn' : 'good');
  }
  unhitch(): void { if (!this.world.towing.release()) this.say(text.problem.occupied, 'warn'); }
  get handsOn(): boolean {
    const { world } = this;
    // With a ranged weapon you also fight those who are far away.
    const fighting = world.player.gear?.blueprint === 'ranged' ? world.threatNear() : world.zombiesNear(world.player, CLICK_DANGER).length > 0;
    return this.screen === null && !this.build.active && !fighting;
  }
  interact(index: number): void {
    this.perform(this.world.interaction.current?.prompts[index]);
  }
  private perform(prompt: Prompt | undefined): void {
    if (this.screen || this.build.active || !prompt) return;
    if (!prompt.enabled) {
      if (prompt.problem) this.say(text.problem[prompt.problem], 'warn');
      return;
    }
    // The same click must not also press the screen that is opening.
    this.input.mouse.clicked = false;
    prompt.run();
  }
  consume(id: string): void {
    const { player, events } = this.world;
    const effect = ITEMS[id].use;
    if (!effect || player.bag.take(id, 1) === 0) return;
    player.apply(effect);
    events.emit('consumed', { id });
  }
  discardItem(id: string): void { this.world.player.bag.take(id, 1); }
  discardGear(index: number): void {
    const { player } = this.world;
    player.drop(player.gears[index]);
  }

  /** Sets the game aside as it is, to find it again if the page is reloaded or closed. */
  suspend(): void {
    this.sinceSuspend = 0;
    if (this.playing && this.world.player.alive) this.saves.suspend(this.slot, serialize(this.world));
  }
  /** Writes the checkpoint. Only the start and `Checkpoint` ask for it. */
  save(): boolean {
    const done = this.saves.store(this.slot, serialize(this.world));
    if (!done) this.say(text.message.saveFailed, 'bad');
    return done;
  }

  // ── Loop ────────────────────────────────────────────────────
  frame(elapsed: number): void {
    const dt = Math.min(0.1, elapsed);
    // While loading, the sculpting of the characters slows everything down.
    if (!(this.screen instanceof LoadingScreen) && !this.view.changingQuality) this.graphics.frame(elapsed);
    this.board.refresh();
    this.handleKeys(dt);
    this.reportNight();
    const paused = this.screen?.pauses === true;
    this.steer(dt);
    if (!paused) this.simulate(dt);
    this.platform.gameplay(this.playing && !paused && this.world.player.alive);
    this.updateBuild();
    this.view.update(dt, { building: this.build.active, roofs: this.build.active && this.build.working === 'roof', lead: { x: this.playing ? 0 : -4, y: 0 } });
    this.view.render();
    this.drawUi(dt);
    this.sounds.update(dt, paused);
    this.sinceSuspend += dt;
    if (this.sinceSuspend > SAVE.suspendEvery) this.suspend();
    this.input.endFrame();
  }

  /** The report waits for a quiet moment: no zombies close by, hands and screen free. */
  private reportNight(): void {
    const { world, input } = this;
    const busy = this.screen !== null || this.build.active || world.player.task !== null || world.orders.current !== null || input.mouse.down || input.mouse.rightDown;
    if (!this.playing || busy || !world.player.alive || world.threatNear()) return;
    const report = world.night.take();
    if (report) this.open(new NightReportScreen(report));
  }

  /** Small steps that fill the frame exactly: no stutter on screens that are not 60 Hz. */
  private simulate(dt: number): void {
    const span = dt * this.world.leisure.timeScale;
    const steps = Math.min(MAX_STEPS, Math.max(1, Math.ceil(span / STEP - 0.1)));
    const step = Math.min(STEP * 1.1, span / steps);
    for (let i = 0; i < steps; i++) this.world.step(step);
  }

  private handleKeys(dt: number): void {
    if (!this.playing || !this.world.player.alive) return;
    const { input } = this;
    if (input.wasPressed('back') || (this.screen && input.mouse.right)) this.goBack();
    if (input.wasPressed('pause')) this.toggle(PauseScreen, () => new PauseScreen());
    if (this.screen instanceof MiniGameScreen) return;
    this.menuKeys();
    this.viewTurn.update(input, this.view.rig, dt);
    if (!this.screen) this.playerKeys();
  }

  private menuKeys(): void {
    const { input } = this;
    if (input.wasPressed('craft')) this.toggle(CraftScreen, () => new CraftScreen());
    if (input.wasPressed('bag')) this.toggle(BagScreen, () => new BagScreen());
    if (input.wasPressed('map')) this.toggleMap();
    if (input.wasPressed('build')) { this.open(null); if (this.build.active || !this.world.player.task) this.build.toggle(); }
    if (input.wasPressed('mend') && (!this.screen || this.screen instanceof NightReportScreen)) this.mendAll();
  }

  private toggle(type: abstract new (...args: never[]) => Screen, create: () => Screen): void { this.open(this.screen instanceof type ? null : create()); }

  private goBack(): void {
    const { screen, input: { mouse } } = this;
    if (!screen) {
      if (this.build.active) this.build.cancel();
      return;
    }
    if (screen.ownsRightClick && mouse.right) return;
    this.open(null);
    // The same click must not also send the character walking.
    mouse.right = false;
  }

  private playerKeys(): void {
    const { input, world } = this;
    const { player } = world;
    if (input.wasPressed('dodge')) world.motion.dodge(world);
    if (input.wasPressed('torch')) { player.torch = !player.torch; this.audio.play('click'); }
    HANDLING_KEYS.forEach((action) => { if (input.wasPressed(action)) this.build.act(action); });
    (['slot1', 'slot2', 'slot3', 'slot4', 'slot5', 'slot6'] as const).forEach((slot, i) => { if (input.wasPressed(slot)) player.equip(i); });
    ([['eat', 'hunger'], ['drink', 'thirst'], ['heal', 'health']] as const).forEach(([action, vital]) => { if (input.wasPressed(action)) this.quickUse(vital); });
    (['interact', 'second'] as const).forEach((action, i) => { if (input.wasPressed(action)) this.interact(i); });
    if (input.mouse.zoom !== 0 && !this.ui.covered) this.view.rig.zoomBy(input.mouse.zoom);
  }

  private quickUse(vital: VitalId): void {
    const { player } = this.world;
    const id = bestFor(vital, (item) => player.bag.count(item), 100 - player.vitals[vital]);
    if (id) this.consume(id);
    else this.say(text.message.empty, 'warn');
  }

  private steer(dt: number): void {
    const { input, world, view } = this;
    const { intent } = world.player;
    const free = this.playing && !this.screen;
    const axis = (plus: boolean, minus: boolean): number => (free ? Number(plus) - Number(minus) : 0);
    const move = view.rig.orient(axis(input.isHeld('right'), input.isHeld('left')), axis(input.isHeld('down'), input.isHeld('up')));
    const hands = free && !this.build.active;
    intent.keepTarget = hands && this.hud.promptHovered(this.ui);
    if (input.mouse.clicked) this.worldPress = hands && !this.ui.covered && !this.useClicked();
    // A click can start and end within the same frame: it still counts as a strike.
    const attack = hands && (input.mouse.down || input.mouse.clicked) && this.worldPress;
    // Keys and manual strikes take precedence over what had been ordered.
    if (move.x !== 0 || move.y !== 0 || attack) world.orders.cancel();
    else this.pointer.update(world, input, { free: free && !this.ui.covered, building: this.build.active }, dt);
    Object.assign(intent, { moveX: move.x, moveY: move.y, attack, sprint: input.isHeld('sprint') });
    intent.cursor = free ? view.rig.toGround(input.mouse.x, input.mouse.y, AIM.pointHeight) : null;
    if (free) this.aimAt(view.rig.toGround(input.mouse.x, input.mouse.y, AIM.height));
  }

  /** Clicking a thing uses it, walking there if it is far. With the dead close by, it strikes. */
  private useClicked(): boolean {
    if (!this.handsOn) return false;
    const touched = this.touched();
    if (!touched) return this.pointer.send(this.world, this.input.mouse);
    this.world.orders.cancel();
    this.perform(touched.prompts[0]);
    return true;
  }

  /** What you see is what counts; where the cursor passes between branches or beside a thin object, its tile is enough. */
  private touched(): Interaction | null {
    const { input: { mouse }, world: { interaction }, world, view: { rig, picker } } = this;
    const seen = picker.seen(world, mouse.x, mouse.y);
    if (seen) return interaction.with(seen);
    const { current } = interaction;
    const over = current && TOUCH_HEIGHTS.some((height) => distToRect(rig.toGround(mouse.x, mouse.y, height), current.target.rect) <= 0);
    return over ? current : null;
  }

  private aimAt(cursor: Point): void {
    const { player } = this.world;
    const [dx, dy] = [cursor.x - player.x, cursor.y - player.y];
    const length = Math.hypot(dx, dy);
    if (length > AIM.deadZone) { player.intent.aimX = dx / length; player.intent.aimY = dy / length; }
  }

  private updateBuild(): void {
    const { build, view, input, world } = this;
    if (!build.active) { view.ghost.hide(); view.areas.hide(); view.supply.hide(); return; }
    const { x, y, pressX, pressY } = input.mouse;
    const roofs = build.working === 'roof';
    const height = roofs ? BUILDING.roofHeight : 0;
    const cursor = view.rig.toGround(x, y, height);
    const seen = this.ui.covered || build.held ? null : view.picker.pick(world, x, y, roofs);
    build.update(world, { cursor, pressed: view.rig.toGround(pressX, pressY, height), seen }, input.mouse, !this.ui.covered);
    if (build.held) view.ghost.show(build.held, build.spots, cursor, build.carried);
    else view.ghost.outline(build.subject, cursor, build.chosen !== null);
    const { own, supply } = build.zones(world);
    // Merely passing over something does not darken everything else.
    view.areas.show(own, cursor, build.held || build.chosen ? OUTSIDE_SHADE : 0);
    view.supply.show(supply, cursor);
  }

  private drawUi(dt: number): void {
    const { ui } = this;
    ui.begin();
    // What lies under a window is only looked at: in small ones the window covers the buttons, and a click would press both.
    ui.inert = this.screen?.modal === true;
    // Under the loading screen as well, unseen: the first time, the browser needs a good fifth of a second to draw them.
    const loading = this.screen instanceof LoadingScreen;
    if (this.playing || loading) this.hud.draw(ui, this, dt);
    if (this.build.active || loading) this.buildPanel.draw(ui, this, dt);
    ui.inert = false;
    this.screen?.draw(ui, this, dt);
    if (this.playing && !this.screen?.pauses) this.guide();
    ui.end();
  }

  /** Comes last: it points at what has just been drawn. */
  private guide(): void {
    const { ui, world, build, tutorial } = this;
    if (tutorial.finished(world, this.screen !== null || build.active)) this.hud.notify(text.tutorial.done, C.green, true);
    const hint = tutorial.hint(world, build, { marks: ui.marks, free: (point) => this.inView(point), thingAt: (point) => this.thingAt(point) });
    if (hint) drawCoach(ui, this, hint);
  }

  private thingAt({ x, y }: Point): ResourceNode | Structure | null {
    const at = this.view.rig.toScreen(x, 0, y);
    return this.view.picker.thing(this.world, at.x, at.y);
  }

  /** Can this point of the ground be clicked, with room around it for a hint? Panels are full of gaps where nobody would click. */
  private inView({ x, y }: Point): boolean {
    const { ui, view: { rig } } = this;
    const at = this.locate(x, 0, y);
    return rig.faces(x, y) && at.x > 40 && at.x < ui.w - 40 && at.y > 110 && at.y < ui.h - 150 && !ui.panelAt(at.x, at.y);
  }
}
