/** Rovine disegnate a caratteri. Le mura e le porte sono strutture vere: si riparano o si smontano. */
export interface Prefab { readonly rows: readonly string[]; readonly ground: 'concrete' | 'dirt' }

export const LEGEND: Readonly<Record<string, { readonly structure?: string; readonly node?: string }>> = {
  '#': { structure: 'brickwall' }, w: { structure: 'ruinwindow' }, D: { structure: 'olddoor' },
  c: { node: 'cabinet' }, f: { node: 'oldfridge' }, l: { node: 'locker' }, m: { node: 'medcabinet' }, v: { node: 'vending' },
  t: { node: 'oldtv' }, x: { node: 'crate' }, r: { node: 'rubble' }, p: { node: 'pump' }, b: { node: 'barrel' }, o: { node: 'tires' }, g: { node: 'trash' }, q: { node: 'pallet' },
};

/** `.` pavimento · spazio: terreno · `,` muro crollato (solo pavimento) */
export const PREFABS: Readonly<Record<string, Prefab>> = {
  cottage: { ground: 'dirt', rows: [
    '##w##,##',
    '#c..#..#',
    '#...D..w',
    'w...#..#',
    '#..f#,##',
    '##D##g  ',
  ] },
  house: { ground: 'dirt', rows: [
    '###w##w###',
    '#c..#...f#',
    '#...D...x#',
    'w...#....w',
    '##D##....#',
    '#t.......#',
    '#...,..c.#',
    '##w##D####',
  ] },
  station: { ground: 'concrete', rows: [
    ' p  p      ',
    '           ',
    ' p  p    b ',
    '           ',
    '#w,D#w#### ',
    '#.....#..# ',
    'w.v...D.l# ',
    '#x...v#.l# ',
    '######w### ',
  ] },
  clinic: { ground: 'concrete', rows: [
    '#w##D##w##',
    '#m......m#',
    '#........w',
    '###D##D###',
    '#m..#...m#',
    '#..g#.r..,',
    '##w####w##',
  ] },
  garage: { ground: 'concrete', rows: [
    '##,,,,####',
    '#........#',
    '#o......l#',
    'w.......l#',
    '#o..b...x#',
    '####w#D###',
    'q o    g  ',
  ] },
  shop: { ground: 'concrete', rows: [
    '#ww,D,ww#',
    '#.......#',
    '#v.c.c.v#',
    '#..c.c..#',
    '#.......w',
    '###D#####',
    '#x.x#    ',
    '#####  g ',
  ] },
};
