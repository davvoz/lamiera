import { QUALITIES, type QualityId } from '../config/graphics';
import type { SettingsRepository } from '../infra/SettingsRepository';
import { AutoQuality } from './AutoQuality';

export type GraphicsMode = QualityId | 'auto';
/** The order in which the button goes round them. */
const MODES: readonly GraphicsMode[] = ['auto', 'high', 'medium', 'low'];
const RICHEST: QualityId = 'high';
const isQuality = (id: unknown): id is QualityId => QUALITIES.some((quality) => quality === id);

/** How rich the graphics are: as chosen with the button or, until then, as much as the computer can take. */
export class GraphicsChoice {
  /** Null when the player has chosen a level. */
  private auto: AutoQuality | null = null;
  private fixed: QualityId = RICHEST;

  constructor(private readonly settings: Pick<SettingsRepository, 'graphics' | 'autoGraphics'>, private readonly apply: (level: QualityId) => void) {
    const { graphics, autoGraphics } = settings;
    if (isQuality(graphics)) this.fixed = graphics;
    // It starts from what it found last time: a slow computer must not suffer again at every visit.
    else this.auto = new AutoQuality(isQuality(autoGraphics) ? autoGraphics : RICHEST);
    apply(this.level);
  }

  get mode(): GraphicsMode { return this.auto ? 'auto' : this.fixed; }
  get level(): QualityId { return this.auto?.level ?? this.fixed; }

  next(): void {
    const mode = MODES[(MODES.indexOf(this.mode) + 1) % MODES.length];
    // Going back to automatic also measures the computer afresh.
    this.auto = mode === 'auto' ? new AutoQuality(RICHEST) : null;
    if (mode !== 'auto') this.fixed = mode;
    this.settings.graphics = mode === 'auto' ? null : mode;
    if (this.auto) this.settings.autoGraphics = null;
    this.apply(this.level);
  }

  /** To be called at every frame drawn, with how long it took in seconds. */
  frame(elapsed: number): void {
    if (!this.auto?.frame(elapsed)) return;
    this.settings.autoGraphics = this.level;
    this.apply(this.level);
  }
}
