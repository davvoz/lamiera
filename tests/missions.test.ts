import { describe, expect, it, vi } from 'vitest';
import { CRATE_LUCK, CRATE_ROUND, CRATES, DAILY, MEDALS, PRIZES, RANKS, WEEKLY, XP } from '../src/config/missions';
import { ITEMS, RECIPES } from '../src/config/items';
import { NODES } from '../src/config/nodes';
import { OBJECTIVES } from '../src/config/objectives';
import { STRUCTURES } from '../src/config/structures';
import { HORDES } from '../src/config/balance';
import { calendarOf } from '../src/domain/missions/calendar';
import { drawDaily, drawLoot, drawWeekly, type Loot, suits } from '../src/domain/missions/draw';
import { MissionBoard, type MissionState } from '../src/domain/missions/MissionBoard';
import { deserialize, serialize } from '../src/domain/save';
import { World } from '../src/domain/World';
import { it as text } from '../src/i18n/it';
import { LocalMissionRepository } from '../src/infra/MissionRepository';
import type { KeyValueStore } from '../src/infra/platform/Platform';

function memory(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (key) => data.get(key) ?? null, setItem: (key, value) => { data.set(key, value); }, removeItem: (key) => { data.delete(key); } };
}
/** A board with a clock that can be moved by hand. Monday 4 January 2027, ten in the morning. */
function desk(disk = memory()) {
  const clock = { now: new Date(2027, 0, 4, 10), learning: false };
  const open = (): MissionBoard => new MissionBoard(new LocalMissionRepository(() => disk), () => clock.now, () => !clock.learning);
  const next = (board: MissionBoard, days = 1): void => { clock.now = new Date(clock.now.getFullYear(), clock.now.getMonth(), clock.now.getDate() + days, 10); board.refresh(); };
  return { clock, disk, open, next };
}
function seated(board: MissionBoard, slot = 0, stage = OBJECTIVES.length): World {
  const world = new World(1);
  world.objectives.index = stage;
  board.bind(world, slot);
  return world;
}
/** Opens every crate there is, and returns what was in them. */
function openAll(board: MissionBoard): Loot[] {
  const found: Loot[] = [];
  for (let loot = board.claim(); loot; loot = board.claim()) found.push(loot);
  return found;
}
const fromDay = { source: 'day', grade: 'common' };
const fromRank = { source: 'rank', grade: 'common' };
const ALL = [...DAILY.flat(), ...WEEKLY];
/** Makes happen, once, what a mission asks for. */
function happen(world: World, id: string): void {
  const { on, match } = ALL.find((m) => m.id === id)!;
  const name = [match].flat()[0] ?? 'player';
  const payloads: Record<string, object> = { zombieDied: { zombie: { kind: 'walker', horde: false }, by: name, angle: 0 }, nodeRemoved: { node: { defId: name } }, searched: { node: { defId: 'car' } } };
  world.events.emit(on as 'dawn', (payloads[on] ?? { id: name, qty: 1, day: 3, size: 1, gain: 1 }) as { day: number });
}
/** Stops at the last one: an event can move more than one mission. */
function finishDay(board: MissionBoard, world: World): void {
  board.daily.forEach(({ def }) => { for (let i = 0; i < def.count * 2 && !board.daily.find((m) => m.def.id === def.id)!.done; i++) happen(world, def.id); });
}

describe('configurazione delle missioni', () => {
  it('ognuna ha un nome, e parla di cose che esistono', () => {
    expect(ALL.filter((m) => !text.mission[m.id])).toEqual([]);
    expect(new Set(ALL.map((m) => m.id)).size).toBe(ALL.length);
    const known: Record<string, readonly string[]> = {
      gain: Object.keys(ITEMS), crafted: Object.values(RECIPES).map((r) => r.out), placed: Object.keys(STRUCTURES), nodeRemoved: Object.keys(NODES), zombieDied: ['player', ...Object.keys(STRUCTURES)],
    };
    expect(ALL.flatMap((m) => [m.match ?? []].flat().filter((id) => !known[m.on]?.includes(id)))).toEqual([]);
    expect(ALL.filter((m) => m.after && !OBJECTIVES.some((o) => o.id === m.after))).toEqual([]);
  });
  it('le casse contengono oggetti veri e non sfondano lo zaino; i premi si costruiscono solo se vinti', () => {
    Object.values(CRATES).forEach(({ things, pool }) => {
      expect(pool.filter(([id, fewest, most]) => !ITEMS[id] || fewest < 1 || fewest > most)).toEqual([]);
      const heaviest = pool.map(([id, , most]) => ITEMS[id].weight * most).sort((a, b) => b - a).slice(0, things);
      expect(heaviest.reduce((sum, weight) => sum + weight, 0)).toBeLessThan(20);
    });
    expect(Object.keys(STRUCTURES).filter((id) => STRUCTURES[id].prize)).toEqual([...PRIZES]);
  });
  it('che cosa c’è in una cassa non si può prevedere, ma aperta due volte è la stessa', () => {
    const seen = new Set<string>();
    let lucky = 0;
    for (let seed = 0; seed < 1000; seed++) {
      const loot = drawLoot('common', seed);
      expect(drawLoot('common', seed)).toEqual(loot);
      const { things, pool } = CRATES[loot.lucky ? 'rich' : 'common'];
      expect(Object.keys(loot.content)).toHaveLength(things);
      expect(Object.entries(loot.content).every(([id, n]) => pool.some(([item, fewest, most]) => item === id && n >= fewest && n <= most))).toBe(true);
      expect(drawLoot('rich', seed).lucky).toBe(false);
      lucky += Number(loot.lucky);
      seen.add(Object.keys(loot.content).sort((a, b) => a.localeCompare(b)).join());
    }
    expect(seen.size).toBeGreaterThan(100);
    expect(Math.abs(lucky / 1000 - CRATE_LUCK)).toBeLessThan(0.05);
  });
  it('chi ha appena finito il tutorial trova sempre qualcosa di adatto, e di vario', () => {
    const start = OBJECTIVES.findIndex((o) => o.id === 'campfire') + 1;
    DAILY.forEach((group) => expect(group.filter((m) => suits(m, start)).length).toBeGreaterThanOrEqual(2));
    let past: string[] = [];
    for (let day = 20000; day < 20200; day++) {
      const drawn = DAILY.reduce<ReturnType<typeof drawDaily>[]>((others, _, group) => [...others, drawDaily(group, day, start, past, others)], []);
      expect(drawn.every((m) => suits(m, start))).toBe(true);
      expect(new Set(drawn.map((m) => m.on)).size).toBe(DAILY.length);
      expect(drawn.slice(0, 2).filter((m) => past.includes(m.id))).toEqual([]);
      past = drawn.map((m) => m.id);
    }
  });
  it('col tempo escono tutte, e la settimanale cambia sempre', () => {
    const seen = new Set<string>();
    let weekly = drawWeekly(1, null);
    expect(weekly).toBe(WEEKLY[0]);
    for (let i = 0; i < 300; i++) {
      DAILY.forEach((_, group) => seen.add(drawDaily(group, 20000 + i, OBJECTIVES.length, [], []).id));
      const next = drawWeekly(i, weekly.id);
      expect(next.id).not.toBe(weekly.id);
      weekly = next;
    }
    expect(DAILY.flat().filter((m) => !seen.has(m.id))).toEqual([]);
  });
});

describe('il calendario', () => {
  it('cambia alla mezzanotte del giocatore, e la settimana comincia di lunedì', () => {
    const sunday = calendarOf(new Date(2027, 0, 3, 23, 59));
    const monday = calendarOf(new Date(2027, 0, 4, 0, 1));
    expect([monday.day - sunday.day, monday.week - sunday.week]).toEqual([1, 1]);
    expect(calendarOf(new Date(2027, 0, 10, 12)).week).toBe(monday.week);
    expect([sunday.hoursLeft, monday.hoursLeft]).toEqual([1, 24]);
  });
  it('anche con l’ora legale un giorno resta un giorno', () => {
    const days = Array.from({ length: 366 }, (_, i) => calendarOf(new Date(2027, 0, 1 + i, 0, 30)).day);
    expect(days.every((day, i) => i === 0 || day === days[i - 1] + 1)).toBe(true);
  });
});

describe('le missioni del giorno', () => {
  it('tre, si contano giocando, e finite tutte danno una cassa sola', () => {
    const { open } = desk();
    const board = open();
    const ready = vi.fn();
    board.events.on('crateReady', ready);
    const world = seated(board);
    expect(board.daily).toHaveLength(3);
    expect(board.crate).toBeNull();
    finishDay(board, world);
    expect([board.dayDone, ready.mock.calls.length, board.crate]).toEqual([true, 1, fromDay]);
    board.daily.forEach(({ def }) => happen(world, def.id));
    expect(ready).toHaveBeenCalledTimes(1);
  });
  it('durante il tutorial non si conta niente', () => {
    const { open, clock } = desk();
    clock.learning = true;
    const board = open();
    finishDay(board, seated(board));
    expect(board.daily.every((m) => m.count === 0)).toBe(true);
  });
  it('chiusa non dice cosa contiene; aprirla dà i rifornimenti una volta', () => {
    const { open } = desk();
    const board = open();
    const world = seated(board);
    finishDay(board, world);
    const before = { ...world.player.bag.toJSON() };
    expect(board.crate).toEqual(fromDay);
    const loot = board.claim()!;
    Object.entries(loot.content).forEach(([id, n]) => expect(world.player.bag.count(id)).toBe((before[id] ?? 0) + n));
    // A day of missions is also worth the second rank, with its own crate.
    expect([board.crate, openAll(board).length, board.claim(), board.stage]).toEqual([fromRank, 1, null, 0]);
  });
  it('il giorno dopo cambiano; chi salta dei giorni riprende dalla stessa cassa', () => {
    const { open, next } = desk();
    const board = open();
    const world = seated(board);
    finishDay(board, world);
    openAll(board);
    next(board);
    expect(board.daily.every((m) => m.count === 0)).toBe(true);
    next(board, 9);
    expect(board.stage).toBe(1);
    finishDay(board, world);
    expect([board.stage, board.crate]).toEqual([1, fromDay]);
  });
  it('la settima del giro è ricca, poi si ricomincia', () => {
    const { open, next } = desk();
    const board = open();
    const world = seated(board);
    const grades = Array.from({ length: CRATE_ROUND.length + 1 }, () => {
      finishDay(board, world);
      const grade = board.crate?.grade;
      openAll(board);
      next(board);
      return grade;
    });
    expect(grades).toEqual([...CRATE_ROUND, CRATE_ROUND[0]]);
    expect(grades[6]).toBe('rich');
  });
  it('una cassa non aperta resta lì anche nei giorni seguenti', () => {
    const { open, next } = desk();
    const board = open();
    const world = seated(board);
    finishDay(board, world);
    next(board);
    finishDay(board, world);
    expect(openAll(board)).toHaveLength(3);
  });
  it('riaprendo il gioco si ritrova tutto; l’orologio indietro di un giorno non le rifà', () => {
    const { open, clock, next } = desk();
    const board = open();
    happen(seated(board), board.daily[0].def.id);
    const again = open();
    seated(again);
    expect(again.daily).toEqual(board.daily);
    expect(again.daily[0].count).toBe(1);
    next(again, -1);
    expect(again.daily[0].count).toBe(1);
    clock.now = new Date(2030, 0, 1);
    again.refresh();
    clock.now = new Date(2027, 0, 5);
    again.refresh();
    expect(again.daily.every((m) => m.count === 0)).toBe(true);
  });
  it('passando a una partita appena iniziata, ciò che è fuori portata e non cominciato cambia', () => {
    const { open, next } = desk();
    const board = open();
    const start = OBJECTIVES.findIndex((o) => o.id === 'campfire') + 1;
    seated(board);
    for (let i = 0; i < 40; i++) {
      next(board);
      seated(board);
      const [kept] = board.daily;
      happen(seated(board), kept.def.id);
      seated(board, 1, start);
      expect(board.daily[0].def).toBe(kept.def);
      expect(board.daily.slice(1).filter((m) => m.count === 0 && !suits(m.def, start))).toEqual([]);
    }
  });
  it('finché non si comincia non scrive niente, e riaprendo sono le stesse', () => {
    const { open, disk, next } = desk();
    const board = open();
    seated(board);
    expect(disk.data.size).toBe(0);
    next(board);
    const again = open();
    seated(again);
    expect([again.daily, again.weekly]).toEqual([board.daily, board.weekly]);
  });
  it('una al giorno si può cambiare, finché non è fatta', () => {
    const { open, next } = desk();
    const board = open();
    const world = seated(board);
    for (let day = 0; day < 30; day++) {
      const before = board.daily.map((m) => m.def.id);
      happen(world, before[1]);
      expect([board.canSwap(1), board.swap(1), board.swap(0), board.canSwap(2)]).toEqual([true, true, false, false]);
      const after = board.daily.map((m) => m.def.id);
      expect([after[0], after[2]]).toEqual([before[0], before[2]]);
      expect(before).not.toContain(after[1]);
      expect(board.daily[1].count).toBe(0);
      const again = open();
      expect([again.daily.map((m) => m.def.id), again.canSwap(0)]).toEqual([after, false]);
      next(board);
    }
    finishDay(board, world);
    expect([board.canSwap(0), board.swap(0)]).toEqual([false, false]);
  });
  it('un mondo lasciato non conta più', () => {
    const { open } = desk();
    const board = open();
    const old = seated(board);
    seated(board);
    happen(old, board.daily[0].def.id);
    expect(board.daily[0].count).toBe(0);
  });
});

describe('le casse e il checkpoint', () => {
  const won = () => {
    const board = desk().open();
    const world = seated(board);
    finishDay(board, world);
    return { board, world };
  };
  it('chi muore prima dell’alba la ritrova da aprire', () => {
    const { board, world } = won();
    const checkpoint = JSON.parse(JSON.stringify(serialize(world)));
    const first = openAll(board);
    const suspended = JSON.parse(JSON.stringify(serialize(world)));
    board.bind(deserialize(suspended), 0);
    expect(board.crate).toBeNull();
    board.bind(deserialize(checkpoint), 0);
    expect(board.crate).toEqual(fromDay);
    // Dying is no way to try one's luck again.
    expect(openAll(board)).toEqual(first);
  });
  it('non si apre anche in un’altra partita, e dopo l’alba è sistemata per sempre', () => {
    const { board, world } = won();
    const before = JSON.parse(JSON.stringify(serialize(world)));
    openAll(board);
    board.bind(new World(2), 1);
    expect(board.crate).toBeNull();
    board.bind(world, 0);
    world.events.emit('checkpoint', { day: 2 });
    board.bind(deserialize(before), 0);
    expect(board.crate).toBeNull();
  });
  it('le partite salvate prima delle missioni si caricano', () => {
    const { deliveries, ...old } = serialize(new World(1));
    expect(deliveries).toEqual([]);
    expect(deserialize(old).deliveries).toEqual([]);
  });
});

describe('la missione della settimana', () => {
  it('chiede tre giornate, non scade, e vince una decorazione', () => {
    const { open, next } = desk();
    const board = open();
    const world = seated(board);
    const done = vi.fn();
    board.events.on('weeklyDone', done);
    expect([board.weekly?.def.id, board.prize, board.owns(PRIZES[0])]).toEqual(['sets', PRIZES[0], false]);
    [0, 8, 8].forEach((days) => { next(board, days); finishDay(board, world); });
    expect(done).toHaveBeenCalledWith({ id: 'sets', prize: PRIZES[0] });
    expect([board.weekly?.done, board.owns(PRIZES[0]), board.prize]).toEqual([true, true, PRIZES[1]]);
    next(board);
    expect(board.weekly?.def.id).toBe('sets');
    next(board, 7);
    expect([board.weekly?.def.id === 'sets', board.weekly?.count]).toEqual([false, 0]);
  });
  it('vinte tutte le decorazioni, dà la cassa più ricca', () => {
    const { disk, open } = desk();
    const board = open();
    const world = seated(board);
    happen(world, board.daily[0].def.id);
    const saved = JSON.parse(disk.data.get('lamiera.missions')!) as MissionState;
    disk.setItem('lamiera.missions', JSON.stringify({ ...saved, won: PRIZES.length, weekly: { id: 'weekHordes', count: 2 } }));
    const rich = open();
    rich.bind(world, 0);
    happen(world, 'weekHordes');
    expect([rich.weekly?.done, rich.prize, rich.crate]).toEqual([true, null, { source: 'day', grade: 'rich' }]);
  });
});

describe('gradi e medaglie', () => {
  it('salgono con ordine, hanno un nome, e dal secondo in poi una cassa', () => {
    expect(RANKS.every((r, i) => i === 0 || r.xp > RANKS[i - 1].xp)).toBe(true);
    expect(RANKS.filter((r) => !text.rank[r.id])).toEqual([]);
    expect(RANKS.map((r) => r.crate !== undefined)).toEqual(RANKS.map((_, i) => i > 0));
    expect(MEDALS.filter((m) => !text.medal[m.id] || !(m.tiers[0] < m.tiers[1] && m.tiers[1] < m.tiers[2]))).toEqual([]);
  });
  it('ogni missione dà i suoi punti, e ogni grado la sua cassa', () => {
    const board = desk().open();
    const world = seated(board);
    const promoted = vi.fn();
    board.events.on('rankUp', promoted);
    const [easy] = board.daily;
    for (let i = 0; i < easy.def.count * 2 && !board.daily[0].done; i++) happen(world, easy.def.id);
    expect(board.career.xp).toBe(XP.daily[0]);
    finishDay(board, world);
    expect(board.career.xp).toBeGreaterThanOrEqual(100);
    expect([board.career.rank, board.career.title.id, promoted.mock.calls]).toEqual([2, RANKS[1].id, [[{ rank: 2 }]]]);
    expect([openAll(board).length, board.crate]).toEqual([2, null]);
  });
  it('gli obiettivi valgono una volta sola, anche ricominciando, e pure durante il tutorial', () => {
    const { open, clock } = desk();
    clock.learning = true;
    const board = open();
    const reach = (world: World, n: number): void => OBJECTIVES.slice(0, n).forEach(({ id }) => world.events.emit('objective', { id }));
    reach(seated(board, 0, 0), 4);
    expect(board.career.xp).toBe(4 * XP.objective);
    reach(seated(board, 1, 0), 5);
    expect(board.career.xp).toBe(5 * XP.objective);
    const veteran = desk().open();
    reach(seated(veteran, 0, 10), 10);
    expect(veteran.career.xp).toBe(0);
  });
  it('una medaglia passa da bronzo a oro contando in tutte le partite, e resta sul disco', () => {
    const { open } = desk();
    const board = open();
    const won = vi.fn();
    board.events.on('medal', won);
    const cook = MEDALS.find((m) => m.id === 'cook')!;
    const medal = (b: MissionBoard) => b.career.medals.find((m) => m.def.id === 'cook')!;
    let world = seated(board);
    for (let i = 0; i < cook.tiers[2]; i++) {
      if (i === 40) world = seated(board, 1);
      world.events.emit('crafted', { id: 'stew', qty: 1 });
    }
    expect(won.mock.calls.map(([m]) => [m.id, m.tier])).toEqual([['cook', 1], ['cook', 2], ['cook', 3]]);
    expect(medal(open())).toEqual({ def: cook, count: cook.tiers[2], tier: 3, next: null });
  });
  it('un premio di grado perso morendo si ritrova, e oltre l’ultimo grado non succede niente', () => {
    const { open, disk } = desk();
    disk.setItem('lamiera.missions', JSON.stringify({ career: { xp: RANKS.at(-1)!.xp - 1, goals: 99, medals: { cook: 'x', boh: 3 } } }));
    const board = open();
    const world = seated(board);
    const before = JSON.parse(JSON.stringify(serialize(world)));
    finishDay(board, world);
    const found = openAll(board);
    expect(found).toHaveLength(2);
    board.bind(deserialize(before), 0);
    expect(openAll(board)).toEqual(found);
    expect([board.career.rank, board.career.next]).toEqual([RANKS.length, null]);
  });
});

describe('missioni rovinate sul disco', () => {
  it('si ricomincia senza fermare il gioco', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    for (const junk of ['{', '3', '[]', '{"day":1,"daily":[{"id":"boh","count":1}],"crates":[null,{"step":99}],"step":-4}', '{"daily":[null,null,null],"weekly":7}']) {
      const { open, disk } = desk();
      disk.setItem('lamiera.missions', junk);
      const board = open();
      const world = seated(board);
      finishDay(board, world);
      expect([board.daily.length, board.claim() !== null], junk).toEqual([3, true]);
    }
    vi.restoreAllMocks();
  });
  it('se non si può scrivere si gioca lo stesso', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const blocked = () => { throw new Error('vietato'); };
    const board = new MissionBoard(new LocalMissionRepository(() => ({ getItem: blocked, setItem: blocked, removeItem: blocked })), () => new Date(2027, 0, 4), () => true);
    finishDay(board, seated(board));
    expect([board.dayDone, warn.mock.calls.length > 0]).toEqual([true, true]);
    vi.restoreAllMocks();
  });
});

describe('obiettivi lunghi', () => {
  const at = (id: string): World => {
    const world = new World(1);
    world.objectives.index = OBJECTIVES.findIndex((o) => o.id === id);
    return world;
  };
  const night = (world: World, { walls, lost }: { walls: number; lost: number }): void => {
    const built = Array.from({ length: walls }, (_, i) => world.addStructure('woodwall', 30 + i, 30, 0));
    const plan = { day: 2, kind: 'normal', size: 5, sides: [], known: false, waves: [] };
    world.events.emit('hordeStart', { plan });
    built.slice(0, lost).forEach((s) => world.removeStructure(s, true));
    world.events.emit('hordeEnd', { size: 5 });
  };
  it('un’orda senza perdite conta solo se c’era un rifugio da difendere', () => {
    const cases = [{ walls: HORDES.shelter, lost: 0 }, { walls: HORDES.shelter + 3, lost: 1 }, { walls: 2, lost: 0 }].map((nightmare) => {
      const world = at('flawless');
      night(world, nightmare);
      return world.objectives.current?.id;
    });
    expect(cases).toEqual(['lights', 'flawless', 'flawless']);
  });
  it('contano gli abbattuti e i giorni già passati, non chi scoppia da solo', () => {
    const world = at('arsenal');
    world.player.kills = 150;
    world.clock.hours = 24 * 7;
    for (let i = 0; i < 4; i++) world.events.emit('placed', { id: 'turret', structure: world.addStructure('turret', 30 + i, 30, 0) });
    expect([world.objectives.current?.id, world.objectives.progress]).toEqual(['hunter', 150]);
    const zombie = { kind: 'bloated', horde: false } as never;
    world.events.emit('zombieDied', { zombie, angle: 0, by: null });
    world.events.emit('zombieDied', { zombie, angle: 0, by: 'spikes' });
    expect(world.objectives.progress).toBe(151);
  });
});
