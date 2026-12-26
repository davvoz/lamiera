import { BLOATEDS, BRUTES, COLOSSI } from './giants';
import { HERO, sculptHero } from './hero';
import type { Build } from './rig';
import { Sculptor, type Skin, type Weave } from './Sculptor';
import { RUNNERS, SABOTEURS, SCREAMERS } from './stalkers';
import { WALKERS } from './walkers';

/** A body: its proportions and how it is sculpted. */
export interface FigureDef { readonly build: Build; readonly sculpt: (s: Sculptor) => void }

/** All the characters. Several bodies for the same entry are variants, chosen individual by individual. */
export const FIGURES: Readonly<Record<string, readonly FigureDef[]>> = {
  hero: [{ build: HERO, sculpt: sculptHero }],
  walker: WALKERS, runner: RUNNERS, saboteur: SABOTEURS, screamer: SCREAMERS, bloated: BLOATEDS, brute: BRUTES, colossus: COLOSSI,
};

export interface FigureOrder { readonly kind: string; readonly variant: number }
export const ALL_FIGURES: readonly FigureOrder[] = Object.entries(FIGURES).flatMap(([kind, variants]) => variants.map((_, variant) => ({ kind, variant })));

/** The body that is seen and the silhouette that casts the shadow. */
export interface Sculpture { readonly body: Skin; readonly shadow: Skin }

const HERO_MESH: Weave = { coarse: 1 };
/** A dead one covers about a hundred pixels, and there are many of them: a wider mesh costs half as much and goes unnoticed. */
const CROWD_MESH: Weave = { coarse: 1.6 };
const SHADOW_MESH: Weave = { coarse: 2.6, silhouette: true };

export function sculptFigure({ kind, variant }: FigureOrder): Sculpture {
  const { build, sculpt } = FIGURES[kind][variant];
  const cast = (weave: Weave): Skin => {
    const sculptor = new Sculptor(build, variant + 1, weave);
    sculpt(sculptor);
    return sculptor.build();
  };
  return { body: cast(kind === 'hero' ? HERO_MESH : CROWD_MESH), shadow: cast(SHADOW_MESH) };
}
