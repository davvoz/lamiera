import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WorldGenerator } from '../src/domain/WorldGenerator';
import { serialize } from '../src/domain/save';
import { CrazyGamesPlatform } from '../src/infra/platform/CrazyGamesPlatform';
import type { CrazyGamesSdk } from '../src/infra/platform/crazyGamesSdk';
import { createPlatform } from '../src/infra/platform/createPlatform';
import { LocalPlatform } from '../src/infra/platform/LocalPlatform';
import { SdkStorage, WRITE_GAP_MS } from '../src/infra/platform/SdkStorage';
import { LocalSaveRepository } from '../src/infra/SaveRepository';

/** The Data Module, with a note of every call it receives. */
class FakeData {
  readonly kept = new Map<string, string>();
  readonly calls: string[] = [];
  broken: 'read' | 'write' | null = null;
  getItem(key: string): string | null { this.note('read', key); return this.kept.get(key) ?? null; }
  setItem(key: string, value: string): void { this.note('write', key); this.kept.set(key, value); }
  removeItem(key: string): void { this.note('write', key); this.kept.delete(key); }
  count(kind: 'read' | 'write'): number { return this.calls.filter((call) => call.startsWith(kind)).length; }
  private note(kind: 'read' | 'write', key: string): void {
    this.calls.push(`${kind} ${key}`);
    if (this.broken === kind) throw Object.assign(new Error('no'), { code: 'dataModuleDisabled' });
  }
}

beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('salvataggi nel Data Module', () => {
  it('legge ogni chiave una volta e scrive al massimo ogni 30 secondi, solo l’ultimo valore', () => {
    const data = new FakeData();
    const storage = new SdkStorage(data);
    for (let second = 0; second < 120; second += 10) {
      storage.getItem('a');
      storage.setItem('a', `v${second}`);
      expect(storage.getItem('a')).toBe(`v${second}`);
      vi.advanceTimersByTime(10_000);
    }
    expect(data.count('read')).toBe(1);
    expect(data.count('write')).toBeLessThanOrEqual(120_000 / WRITE_GAP_MS + 1);
    storage.flush();
    expect(new SdkStorage(data).getItem('a')).toBe('v110');
  });
  it('quando la pagina si chiude scrive subito ciò che manca, e niente se non manca nulla', () => {
    const data = new FakeData();
    const storage = new SdkStorage(data);
    storage.setItem('a', 'uno');
    storage.flush();
    storage.setItem('a', 'due');
    storage.flush();
    expect(data.count('write')).toBe(2);
    storage.flush();
    storage.setItem('a', 'due');
    vi.advanceTimersByTime(WRITE_GAP_MS * 2);
    expect(data.count('write')).toBe(2);
    storage.removeItem('a');
    storage.flush();
    expect(new SdkStorage(data).getItem('a')).toBeNull();
  });
  it('ciò che non si è potuto leggere non viene mai coperto', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const data = new FakeData();
    data.broken = 'read';
    const saves = new LocalSaveRepository(() => new SdkStorage(data));
    const single = new SdkStorage(data);
    expect(single.getItem('a')).toBeNull();
    data.broken = null;
    expect(() => single.setItem('a', 'nuovo')).toThrow();
    single.flush();
    expect(saves.slots).toEqual([null, null, null]);
    expect(data.count('write')).toBe(0);
  });
  it('una scrittura fallita si dice e si ritenta con la prossima', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const data = new FakeData();
    const storage = new SdkStorage(data);
    const failure = vi.fn();
    storage.onFailure = failure;
    data.broken = 'write';
    storage.setItem('a', 'uno');
    storage.flush();
    expect(failure).toHaveBeenCalledTimes(1);
    data.broken = null;
    storage.setItem('b', 'due');
    storage.flush();
    expect([...data.kept.keys()].sort((a, b) => a.localeCompare(b))).toEqual(['a', 'b']);
  });
  it('tre fortezze enormi, ognuna col suo checkpoint, stanno sotto 1 MB', () => {
    const data = new FakeData();
    const storage = new SdkStorage(data);
    const saves = new LocalSaveRepository(() => storage);
    const world = new WorldGenerator(5).generate();
    // Floor and roof over 60 × 60 tiles, damaged one by one: far beyond what anyone would build.
    for (let x = 18; x < 78; x++) for (let y = 18; y < 78; y++) {
      if (!world.floor.get(x, y)) world.addStructure('woodfloor', x, y, x % 4).hp -= (x * y) % 37;
      if (!world.roof.get(x, y)) world.addStructure('scraproof', x, y, 0).hp -= (x + y) % 23;
    }
    const game = serialize(world);
    const plain = JSON.stringify(game).length;
    [0, 1, 2].forEach((slot) => { saves.store(slot, game); saves.suspend(slot, game); });
    storage.flush();
    const total = [...data.kept].reduce((sum, [key, value]) => sum + key.length + value.length, 0);
    expect(plain * 6).toBeGreaterThan(1_048_576);
    expect(total).toBeLessThan(1_048_576 * 0.8);
    expect(new LocalSaveRepository(() => new SdkStorage(data)).load(2)).toEqual(game);
  });
});

function fakeSdk(environment: CrazyGamesSdk['environment'] = 'crazygames'): { sdk: CrazyGamesSdk; heard: string[]; mute: (muted: boolean) => void } {
  const heard: string[] = [];
  let listener: (settings: { muteAudio?: boolean }) => void = (_settings) => undefined;
  const say = (what: string) => (): void => { heard.push(what); };
  const sdk: CrazyGamesSdk = {
    environment, data: new FakeData(), user: { systemInfo: { locale: 'it-IT' } },
    init: async () => { heard.push('init'); },
    game: {
      settings: { muteAudio: true }, addSettingsChangeListener: (l) => { listener = l; },
      loadingStart: say('loadingStart'), loadingStop: say('loadingStop'), gameplayStart: say('start'), gameplayStop: say('stop'), happytime: say('happy'),
      reportGameCompletedPercentage: (percent) => { heard.push(`${percent}%`); },
    },
  };
  return { sdk, heard, mute: (muted) => listener({ muteAudio: muted }) };
}

describe('CrazyGames', () => {
  it('dice quando si gioca solo se cambia, mai due volte in un secondo', () => {
    const { sdk, heard } = fakeSdk();
    let clock = 0;
    const platform = new CrazyGamesPlatform(sdk, () => clock);
    const frames = (active: boolean, ms: number): void => { for (const end = clock + ms; clock < end; clock += 16) platform.gameplay(active); };
    frames(false, 2000);
    expect(heard).toEqual([]);
    frames(true, 3000);
    frames(false, 200);
    frames(true, 3000);
    expect(heard).toEqual(['start', 'stop', 'start']);
    frames(false, 500);
    frames(true, 200);
    frames(false, 2000);
    expect(heard).toEqual(['start', 'stop', 'start', 'stop']);
  });
  it('il silenzio del sito arriva subito e a ogni cambio', () => {
    const { sdk, mute } = fakeSdk();
    const heard: boolean[] = [];
    new CrazyGamesPlatform(sdk).onMute((muted) => heard.push(muted));
    mute(false);
    expect(heard).toEqual([false, true, false]);
  });
  it('la percentuale va solo avanti', () => {
    const { sdk, heard } = fakeSdk();
    const platform = new CrazyGamesPlatform(sdk);
    [0, 33, 5, 33, 50].forEach((percent) => platform.reportProgress(percent));
    expect(heard).toEqual(['0%', '33%', '50%']);
  });
  it('un SDK che dà errore non ferma il gioco e si lamenta una volta sola', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { sdk } = fakeSdk();
    const broken = { ...sdk, get game(): never { throw new Error('spento'); } };
    const platform = new CrazyGamesPlatform(broken);
    const heard: boolean[] = [];
    platform.onMute((muted) => heard.push(muted));
    platform.celebrate();
    platform.celebrate();
    await vi.advanceTimersByTimeAsync(0);
    expect(heard).toEqual([false]);
    expect(warn).toHaveBeenCalledTimes(2);
  });
  it('si usa solo nella build per il sito; lì un SDK che manca o non parte è un errore', async () => {
    const { sdk, heard } = fakeSdk();
    expect(await createPlatform(false, sdk)).toBeInstanceOf(LocalPlatform);
    expect(heard).toEqual([]);
    expect(await createPlatform(true, sdk)).toBeInstanceOf(CrazyGamesPlatform);
    expect(heard).toEqual(['init']);
    expect(await createPlatform(true, fakeSdk('disabled').sdk)).toBeInstanceOf(LocalPlatform);
    await expect(createPlatform(true, undefined)).rejects.toThrow();
    await expect(createPlatform(true, { ...sdk, init: () => Promise.reject(new Error('rete')) })).rejects.toThrow('rete');
  });
});
