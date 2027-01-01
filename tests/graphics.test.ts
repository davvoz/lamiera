import { describe, expect, it } from 'vitest';
import { AutoQuality } from '../src/app/AutoQuality';
import { GraphicsChoice } from '../src/app/GraphicsChoice';
import { AUTO_QUALITY, GRAPHICS, QUALITIES, type QualityId } from '../src/config/graphics';

/** Plays for some seconds on a computer that reaches the given frames per second at each level. */
function play(auto: Pick<AutoQuality, 'level' | 'frame'>, seconds: number, rates: Record<QualityId, number>): void {
  for (let time = 0; time < seconds;) {
    const elapsed = 1 / rates[auto.level];
    auto.frame(elapsed);
    time += elapsed;
  }
}
const steady = (rate: number): Record<QualityId, number> => ({ low: rate, medium: rate, high: rate });

describe('livelli di grafica', () => {
  it('ogni livello costa almeno quanto quello sotto', () => {
    const cost = QUALITIES.map((id) => GRAPHICS[id]);
    cost.slice(1).forEach((richer, i) => {
      (['ratio', 'samples', 'sunShadow', 'torchShadow', 'lamps'] as const).forEach((key) => expect(richer[key], key).toBeGreaterThanOrEqual(cost[i][key]));
    });
  });
});

describe('grafica automatica', () => {
  it('su un computer veloce non cambia niente, nemmeno per un rallentamento breve', () => {
    const auto = new AutoQuality('high');
    play(auto, 20, steady(60));
    play(auto, AUTO_QUALITY.window * 0.9, steady(35));
    play(auto, 60, steady(60));
    expect(auto.level).toBe('high');
  });
  it('un fermo isolato non è lentezza: cambiare livello ne provocherebbe un altro', () => {
    const auto = new AutoQuality('high');
    // Those recorded in `stalls.log` on a fast computer, where the browser was waiting for the graphics driver.
    [[1.301, 0.054, 0.05], [1.094], [1.503], [1.778, 0.049], [1.99], [0.663]].forEach((stalls) => {
      play(auto, 5.3, steady(60));
      stalls.forEach((stall) => auto.frame(stall));
    });
    play(auto, 20, steady(60));
    expect(auto.level).toBe('high');
  });
  it('si ferma al primo livello fluido', () => {
    const auto = new AutoQuality('high');
    play(auto, 60, { high: 32, medium: 55, low: 60 });
    expect(auto.level).toBe('medium');
  });
  it('su un computer molto lento arriva in fondo in pochi secondi', () => {
    const auto = new AutoQuality('high');
    play(auto, 12, { high: 9, medium: 15, low: 30 });
    expect(auto.level).toBe('low');
  });
  it('resta in basso se lì va meglio, anche se non è ancora fluido', () => {
    const auto = new AutoQuality('high');
    play(auto, 120, { high: 10, medium: 10.2, low: 28 });
    expect(auto.level).toBe('low');
  });
  it('se abbassare non serve torna dov’era e non ci riprova: a 30 fotogrammi può esserci un risparmio di batteria', () => {
    const auto = new AutoQuality('high');
    play(auto, 60, steady(30));
    expect(auto.level).toBe('high');
    play(auto, 60, steady(12));
    expect(auto.level).toBe('high');
  });
  it('un’orda pesante per tutti i livelli non cancella un passo che era servito', () => {
    const auto = new AutoQuality('high');
    play(auto, 60, { high: 35, medium: 60, low: 60 });
    play(auto, 60, steady(33));
    expect(auto.level).toBe('medium');
  });
  it('la pagina nascosta non conta come lentezza', () => {
    const auto = new AutoQuality('high');
    for (let i = 0; i < 30; i++) { auto.frame(30); play(auto, 5, steady(60)); }
    expect(auto.level).toBe('high');
  });
});

describe('scelta della grafica', () => {
  const open = (graphics: string | null = null, autoGraphics: string | null = null): { settings: { graphics: string | null; autoGraphics: string | null }; applied: QualityId[]; choice: GraphicsChoice } => {
    const settings = { graphics, autoGraphics };
    const applied: QualityId[] = [];
    return { settings, applied, choice: new GraphicsChoice(settings, (level) => applied.push(level)) };
  };
  it('all’inizio è automatica; il pulsante fa il giro di tutti i livelli', () => {
    const { settings, applied, choice } = open();
    expect([choice.mode, choice.level]).toEqual(['auto', 'high']);
    const seen = Array.from({ length: 4 }, () => { choice.next(); return [choice.mode, settings.graphics]; });
    expect(seen).toEqual([['high', 'high'], ['medium', 'medium'], ['low', 'low'], ['auto', null]]);
    expect(applied).toEqual(['high', 'high', 'medium', 'low', 'high']);
  });
  it('un livello scelto a mano non cambia da solo', () => {
    const { choice } = open('high');
    play(choice as unknown as AutoQuality, 60, steady(8));
    expect(choice.level).toBe('high');
  });
  it('l’automatica ricorda il livello trovato e lo riprende alla visita dopo', () => {
    const { settings, choice } = open();
    for (let i = 0; i < 400; i++) choice.frame(choice.level === 'high' ? 1 / 30 : 1 / 60);
    expect([settings.graphics, settings.autoGraphics]).toEqual([null, 'medium']);
    expect(open(null, 'medium').choice.level).toBe('medium');
  });
  it('un valore salvato che non esiste vale come automatica', () => {
    const { choice } = open('ultra', 'constructor');
    expect([choice.mode, choice.level]).toEqual(['auto', 'high']);
  });
});
