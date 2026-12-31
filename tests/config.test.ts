import { describe, expect, it } from 'vitest';
import { HORDES } from '../src/config/balance';
import { BLUEPRINTS, PARTS } from '../src/config/gear';
import { HORDE_KINDS } from '../src/config/hordes';
import { ITEMS, RECIPES, START_ITEMS } from '../src/config/items';
import { MAPPING, MARKER_KINDS } from '../src/config/markers';
import { LOOT, NODES } from '../src/config/nodes';
import { OBJECTIVES } from '../src/config/objectives';
import { LEGEND, PREFABS } from '../src/config/prefabs';
import { STRUCTURES } from '../src/config/structures';
import { ZOMBIES } from '../src/config/zombies';
import { it as text } from '../src/i18n/it';
import { partsFor, type BlueprintId } from '../src/domain/model/Gear';
import { gearModelId, ModelLibrary } from '../src/view/assets/ModelLibrary';

const costs = [...Object.values(RECIPES), ...Object.values(PARTS), ...Object.values(STRUCTURES)].map((d) => d.cost);

describe('coerenza della configurazione', () => {
  it('ogni costo, resa e bottino usa oggetti esistenti', () => {
    const used = [...costs, START_ITEMS, ...Object.values(NODES).map((n) => n.yields)].flatMap((c) => Object.keys(c));
    const looted = Object.values(LOOT).flatMap((t) => t.items.map(([id]) => id));
    expect([...used, ...looted].filter((id) => !ITEMS[id])).toEqual([]);
  });
  it('ogni nodo perquisibile ha la sua tabella', () => {
    expect(Object.values(NODES).filter((n) => n.loot && !LOOT[n.loot])).toEqual([]);
  });
  it('ciò che resta dopo un’orda è un mucchio da raccogliere', () => {
    const piles = ['spoils', ...Object.values(ZOMBIES).flatMap((z) => z.spoils ?? [])];
    expect(piles.filter((id) => !NODES[id]?.pick || !NODES[id].loot)).toEqual([]);
  });
  it('ogni oggetto si può ottenere dal mondo o da una ricetta', () => {
    const sources = new Set([...Object.values(RECIPES).map((r) => r.out), ...Object.values(LOOT).flatMap((t) => t.items.map(([id]) => id)), ...Object.values(NODES).flatMap((n) => Object.keys(n.yields))]);
    expect(Object.keys(ITEMS).filter((id) => !sources.has(id))).toEqual([]);
  });
  it('ogni combinazione di pezzi inventabile ha un modello', () => {
    const models = new ModelLibrary();
    const combinations = (Object.keys(BLUEPRINTS) as BlueprintId[]).flatMap((blueprint) => {
      const [cores, middles, mods] = BLUEPRINTS[blueprint].slots.map((slot) => partsFor(blueprint, slot));
      return cores.flatMap((core) => middles.flatMap((middle) => mods.map((mod) => ({ blueprint, parts: [core, middle, mod] }))));
    });
    expect(combinations.length).toBeGreaterThan(300);
    combinations.forEach((gear) => expect(() => models.get(gearModelId(gear)), gearModelId(gear)).not.toThrow());
  });
  it('ogni identificativo ha un nome', () => {
    expect(Object.keys(ITEMS).filter((id) => !(id in text.item))).toEqual([]);
    expect(Object.keys(STRUCTURES).filter((id) => !text.structure[id])).toEqual([]);
    expect(Object.keys(PARTS).filter((id) => !text.part[id])).toEqual([]);
    expect(Object.keys(NODES).filter((id) => !text.node[id])).toEqual([]);
    expect(OBJECTIVES.filter((o) => !text.objective[o.id])).toEqual([]);
    expect([...Object.keys(ZOMBIES), 'fire', 'blast', 'hunger', 'thirst', 'energy', 'wounds'].filter((by) => !text.death[by])).toEqual([]);
  });
  it('ogni orda usa zombie esistenti, e tutto ha un nome', () => {
    const kinds = Object.values(HORDE_KINDS);
    const used = [...HORDES.mix.map(([id]) => id), ...kinds.flatMap((k) => k.mix?.map(([id]) => id) ?? []), ...kinds.flatMap((k) => k.boss ?? [])];
    expect(used.filter((id) => !ZOMBIES[id])).toEqual([]);
    expect(Object.keys(ZOMBIES).filter((id) => !text.zombie[id])).toEqual([]);
    expect(Object.keys(HORDE_KINDS).filter((id) => !text.hordeKind[id])).toEqual([]);
  });
  it('mappa e segnaposto sono oggetti veri, e ogni simbolo ha un nome', () => {
    expect([MAPPING.map, MAPPING.marker].filter((id) => !ITEMS[id] || !RECIPES[id] || !text.itemNote[id])).toEqual([]);
    expect(MARKER_KINDS.filter((id) => !text.marker[id])).toEqual([]);
  });
  it('le rovine usano solo simboli noti e righe della stessa lunghezza', () => {
    Object.values(PREFABS).forEach(({ rows }) => {
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect([...rows.join('')].filter((c) => !' .,'.includes(c) && !LEGEND[c])).toEqual([]);
    });
  });
  it('gli obiettivi puntano a cose costruibili', () => {
    expect(OBJECTIVES.filter((o) => o.on === 'placed' && !STRUCTURES[o.match ?? ''])).toEqual([]);
  });
});
